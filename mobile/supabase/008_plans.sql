-- EverNest step 8: EverNest Plus (the paid plan) and the free plan's limits.
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.
--
-- Nothing changes for anyone until 'paywall_live' is switched to true (at App Store launch):
-- until then everyone is treated as Plus. Existing nests, videos and letters are never taken away;
-- the limits only stop new things from being added on the free plan.

-- ---------- Settings you can change without an app update ----------
create table if not exists public.app_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_config enable row level security;
drop policy if exists "anyone signed in reads app config" on public.app_config;
create policy "anyone signed in reads app config" on public.app_config for select using (auth.uid() is not null);

insert into public.app_config (key, value) values
  ('paywall_live', 'false'::jsonb),
  -- Free plan limits. Change a number here and it applies straight away.
  ('free_limits', '{
     "children": 1,
     "videos": 10,
     "video_seconds": 60,
     "family": 5,
     "story_month": 5,
     "ask": 0,
     "recaps": 1,
     "letters": 1,
     "themes": 2
   }'::jsonb),
  ('lifetime_cap', '500'::jsonb)
on conflict (key) do nothing;

-- ---------- Who has Plus ----------
-- Written only by the server (the RevenueCat webhook), never by the app.
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  source text not null default 'apple' check (source in ('apple', 'google', 'lifetime', 'gift', 'promo')),
  product_id text not null default '',
  expires_at timestamptz,          -- null means it never ends (lifetime, gifts without an end)
  will_renew boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
drop policy if exists "see own subscription" on public.subscriptions;
create policy "see own subscription" on public.subscriptions for select using (user_id = auth.uid());

-- ---------- Helper functions ----------
create or replace function public.paywall_live()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select value::text::boolean from app_config where key = 'paywall_live'), false);
$$;

create or replace function public.free_limit(limit_name text)
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select (value ->> limit_name)::int from app_config where key = 'free_limits'), 0);
$$;

create or replace function public.has_own_subscription(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from subscriptions where user_id = uid and (expires_at is null or expires_at > now()));
$$;

-- Plus belongs to the parents of a nest: if a co-parent pays, both parents have Plus.
create or replace function public.has_plus(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not paywall_live()
    or has_own_subscription(uid)
    or exists (
      select 1 from child_members a
      join child_members b on b.child_id = a.child_id and b.role in ('owner', 'coparent')
      where a.user_id = uid and a.role in ('owner', 'coparent') and has_own_subscription(b.user_id)
    );
$$;

-- A nest has Plus when either parent has it. Family viewers share it.
create or replace function public.child_has_plus(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not paywall_live()
    or exists (select 1 from child_members where child_id = cid and role in ('owner', 'coparent') and has_own_subscription(user_id));
$$;

create or replace function public.video_count(cid uuid)
returns int language sql stable security definer set search_path = public as $$
  select (select count(*) from milestones where child_id = cid and media_type = 'video')::int
       + (select count(*) from milestone_media where child_id = cid and media_type = 'video')::int;
$$;

-- ---------- What the app shows: plan, limits and usage for this nest ----------
create or replace function public.my_plan(cid uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  sub subscriptions;
begin
  if uid is null then raise exception 'Please sign in again.'; end if;
  select * into sub from subscriptions where user_id = uid;
  return jsonb_build_object(
    'live', paywall_live(),
    'plus', has_plus(uid) or (cid is not null and is_child_member(cid) and child_has_plus(cid)),
    'own', has_own_subscription(uid),
    'source', sub.source,
    'expires_at', sub.expires_at,
    'will_renew', sub.will_renew,
    'limits', (select value from app_config where key = 'free_limits'),
    'usage', jsonb_build_object(
      'children', (select count(*) from children where parent_id = uid),
      'videos', case when cid is not null and is_child_member(cid) then video_count(cid) else 0 end,
      'family', case when cid is not null and is_child_member(cid) then (select count(*) from child_members where child_id = cid and role = 'family') else 0 end,
      'letters', case when cid is not null then (select count(*) from future_letters where child_id = cid and author_id = uid) else 0 end,
      'story_month', (select count(*) from ai_usage where user_id = uid and ai_usage.feature = 'story' and created_at >= date_trunc('month', now())),
      'recaps', (select count(*) from ai_usage where user_id = uid and ai_usage.feature = 'recap')
    )
  );
end;
$$;
grant execute on function public.my_plan(uuid) to authenticated;

-- Used by the AI functions: 'ok', or the reason it needs Plus.
create or replace function public.ai_allowed(cid uuid, feature text)
returns text language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if not paywall_live() or has_plus(uid) or (is_child_member(cid) and child_has_plus(cid)) then return 'ok'; end if;
  if feature = 'ask' and free_limit('ask') <= 0 then return 'ask'; end if;
  if feature = 'story' and (select count(*) from ai_usage where user_id = uid and ai_usage.feature = 'story' and created_at >= date_trunc('month', now())) >= free_limit('story_month') then return 'story'; end if;
  if feature = 'recap' and (select count(*) from ai_usage where user_id = uid and ai_usage.feature = 'recap') >= free_limit('recaps') then return 'recap'; end if;
  return 'ok';
end;
$$;
grant execute on function public.ai_allowed(uuid, text) to authenticated;

-- ---------- Free plan limits, checked by the database ----------
-- Messages start with PLUS_REQUIRED: so the app knows to show the EverNest Plus screen.

create or replace function public.check_child_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not has_plus(new.parent_id) and (select count(*) from children where parent_id = new.parent_id) >= free_limit('children') then
    raise exception 'PLUS_REQUIRED:child The free plan has room for one child. EverNest Plus keeps every child in one place.';
  end if;
  return new;
end;
$$;
drop trigger if exists children_plan_limit on public.children;
create trigger children_plan_limit before insert on public.children for each row execute function public.check_child_limit();

create or replace function public.check_video_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.media_type = 'video'
     and (tg_op = 'INSERT' or old.media_type is distinct from 'video')
     and not child_has_plus(new.child_id)
     and video_count(new.child_id) >= free_limit('videos') then
    raise exception 'PLUS_REQUIRED:video The free plan has room for % videos. EverNest Plus adds unlimited video.', free_limit('videos');
  end if;
  return new;
end;
$$;
drop trigger if exists milestones_video_limit on public.milestones;
create trigger milestones_video_limit before insert or update of media_type on public.milestones for each row execute function public.check_video_limit();
drop trigger if exists milestone_media_video_limit on public.milestone_media;
create trigger milestone_media_video_limit before insert on public.milestone_media for each row execute function public.check_video_limit();

create or replace function public.check_family_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'family'
     and not child_has_plus(new.child_id)
     and (select count(*) from child_members where child_id = new.child_id and role = 'family') >= free_limit('family') then
    raise exception 'PLUS_REQUIRED:family This nest already has % family members, the most the free plan allows. Ask the parents to add room.', free_limit('family');
  end if;
  return new;
end;
$$;
drop trigger if exists child_members_family_limit on public.child_members;
create trigger child_members_family_limit before insert on public.child_members for each row execute function public.check_family_limit();

create or replace function public.check_letter_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not has_plus(new.author_id)
     and not child_has_plus(new.child_id)
     and (select count(*) from future_letters where child_id = new.child_id and author_id = new.author_id) >= free_limit('letters') then
    raise exception 'PLUS_REQUIRED:letter The free plan includes one letter. EverNest Plus adds unlimited letters.';
  end if;
  return new;
end;
$$;
drop trigger if exists future_letters_limit on public.future_letters;
create trigger future_letters_limit before insert on public.future_letters for each row execute function public.check_letter_limit();

notify pgrst, 'reload schema';
