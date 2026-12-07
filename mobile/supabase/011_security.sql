-- EverNest step 11: security fixes from the App Store audit (December 2026).
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.
-- Run 008, 009 and 010 first. After this, redeploy the ask, story and recap functions.
--
-- What it does:
--  1. Invite codes: 8 characters from a secure random source, 3 days to use, 5 wrong tries an hour.
--  2. A code works once, ever, so someone who was removed can't rejoin with their old code.
--  3. The parent who started a nest can't be changed from the app, so a co-parent can't take it over.
--  5. AI requests are counted before they run (no slipping past the limit), and the checks block on error.
--  6. Only photos, videos and sound can be uploaded, each nest has a storage allowance,
--     and a file's real type must match what the moment says it is. Themes are checked here too.
--  7. One EverNest Plus subscription covers at most 3 other parents, and a nest has at most 2 co-parents.
--  8. A moment can only use files from its own nest's folder.
--
-- Settings you can change later (Table Editor > app_config):
--   ai_daily_limit (30), max_coparents (2), plus_partners (3), storage_gb ({"free": 25, "plus": 500}),
--   free_themes (["", "evernest", "sky", "blossom"]).

create extension if not exists pgcrypto with schema extensions;

insert into public.app_config (key, value) values
  ('ai_daily_limit', '30'::jsonb),
  ('max_coparents', '2'::jsonb),
  ('plus_partners', '3'::jsonb),
  ('storage_gb', '{"free": 25, "plus": 500}'::jsonb),
  ('free_themes', '["", "evernest", "sky", "blossom"]'::jsonb)
on conflict (key) do nothing;

create or replace function public.config_int(config_key text, fallback int)
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::int from app_config where key = config_key), fallback);
$$;

-- =====================================================================
-- 1 and 2. Invite codes
-- =====================================================================

-- Every try at a code, so wrong guesses can be slowed down. Only the functions below use it.
create table if not exists public.invite_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ok boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists invite_attempts_by_user on public.invite_attempts (user_id, created_at desc);
alter table public.invite_attempts enable row level security;

alter table public.child_invites alter column expires_at set default now() + interval '3 days';

-- A code from a secure random source. No 0/O or 1/I/L, so it's easy to read out loud.
create or replace function public.secure_code(len int)
returns text language plpgsql volatile set search_path = public, extensions as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(len);
  result text := '';
begin
  for i in 0..len - 1 loop
    result := result || substr(alphabet, 1 + (get_byte(bytes, i) % length(alphabet)), 1);
  end loop;
  return result;
end;
$$;

create or replace function public.create_invite(cid uuid, invite_role text, invite_label text default '')
returns public.child_invites language plpgsql security definer set search_path = public as $$
declare
  new_code text;
  result child_invites;
begin
  if invite_role not in ('coparent', 'family') then raise exception 'Unknown role'; end if;
  if invite_role = 'coparent' and not is_child_owner(cid) then
    raise exception 'Only the parent who started this nest can invite a co-parent';
  end if;
  if not can_edit_child(cid) then raise exception 'Only parents can invite people'; end if;
  if invite_role = 'coparent'
     and (select count(*) from child_members where child_id = cid and role = 'coparent') >= config_int('max_coparents', 2) then
    raise exception 'This nest already has % co-parents, the most a nest can have.', config_int('max_coparents', 2);
  end if;
  loop
    new_code := secure_code(8);
    exit when not exists (select 1 from child_invites where code = new_code);
  end loop;
  insert into child_invites (child_id, code, role, label)
  values (cid, new_code, invite_role, coalesce(left(invite_label, 60), ''))
  returning * into result;
  return result;
end;
$$;

-- Join a nest with a code. Returns {"child_id": ...} or {"error": "..."}.
-- Wrong codes are answered (not raised) so the try is still recorded.
drop function if exists public.join_with_code(text);
create or replace function public.join_nest(invite_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  clean text := upper(regexp_replace(coalesce(invite_code, ''), '[^A-Za-z0-9]', '', 'g'));
  inv child_invites;
begin
  if uid is null then return jsonb_build_object('error', 'Please sign in first.'); end if;
  perform pg_advisory_xact_lock(hashtext('join:' || uid::text));
  if (select count(*) from invite_attempts where user_id = uid and not ok and created_at > now() - interval '1 hour') >= 5 then
    return jsonb_build_object('error', 'Too many tries. Wait an hour and try again, or ask for a new code.');
  end if;

  select * into inv from child_invites where code = clean for update;

  -- Pressing Join twice: already in, nothing to do.
  if inv.id is not null and inv.accepted_by = uid
     and exists (select 1 from child_members where child_id = inv.child_id and user_id = uid) then
    return jsonb_build_object('child_id', inv.child_id);
  end if;

  if inv.id is null or inv.expires_at < now() or inv.accepted_by is not null then
    insert into invite_attempts (user_id, ok) values (uid, false);
    return jsonb_build_object('error', case
      when inv.id is null then 'That code doesn''t match an invite. Check it and try again.'
      when inv.accepted_by is not null then 'That code has already been used. Ask for a new one.'
      else 'That code has expired. Ask for a new one.' end);
  end if;

  insert into child_members (child_id, user_id, role) values (inv.child_id, uid, inv.role)
  on conflict (child_id, user_id) do nothing;
  update child_invites set accepted_by = uid, accepted_at = now() where id = inv.id;
  insert into invite_attempts (user_id, ok) values (uid, true);
  return jsonb_build_object('child_id', inv.child_id);
end;
$$;
revoke execute on function public.join_nest(text) from public, anon;
grant execute on function public.join_nest(text) to authenticated;

-- When someone leaves or is removed, the codes they made and nobody used stop working.
create or replace function public.cleanup_after_member_leaves()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from child_invites where child_id = old.child_id and created_by = old.user_id and accepted_by is null;
  return old;
end;
$$;
drop trigger if exists child_members_cleanup on public.child_members;
create trigger child_members_cleanup after delete on public.child_members
  for each row execute function public.cleanup_after_member_leaves();

-- At most 2 co-parents in a nest (change max_coparents in app_config).
create or replace function public.check_coparent_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'coparent'
     and (select count(*) from child_members where child_id = new.child_id and role = 'coparent') >= config_int('max_coparents', 2) then
    raise exception 'This nest already has % co-parents, the most a nest can have.', config_int('max_coparents', 2);
  end if;
  return new;
end;
$$;
drop trigger if exists child_members_coparent_limit on public.child_members;
create trigger child_members_coparent_limit before insert on public.child_members
  for each row execute function public.check_coparent_limit();

-- =====================================================================
-- 3. The parent who started a nest stays its owner
-- =====================================================================

-- Only the server (account deletion handing a nest to a co-parent) can change it.
create or replace function public.protect_child_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.parent_id is distinct from old.parent_id and auth.uid() is not null then
    raise exception 'The parent who started a nest can''t be changed.';
  end if;
  return new;
end;
$$;
drop trigger if exists children_protect_owner on public.children;
create trigger children_protect_owner before update on public.children
  for each row execute function public.protect_child_owner();

-- The old website rule gave full control to whoever is in parent_id. The app's own rules cover the website too.
drop policy if exists "Parents manage their own children" on public.children;

drop policy if exists "owner deletes children" on public.children;
create policy "owner deletes children" on public.children for delete
  using (parent_id = auth.uid() and public.is_child_owner(id));

-- =====================================================================
-- 5. AI requests: counted before they run
-- =====================================================================

-- Called by the AI functions before asking Claude. Returns {"id": n}, {"plus": reason} or {"error": reason}.
-- The request is counted straight away, so many requests at once can't slip past the limits.
create or replace function public.start_ai(cid uuid, feature text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  reason text;
  new_id bigint;
begin
  if uid is null then return jsonb_build_object('error', 'signin'); end if;
  if feature not in ('ask', 'story', 'recap') then return jsonb_build_object('error', 'feature'); end if;
  if not is_child_member(cid) then return jsonb_build_object('error', 'access'); end if;
  perform pg_advisory_xact_lock(hashtext('ai:' || uid::text));
  if (select count(*) from ai_usage where user_id = uid and created_at > now() - interval '24 hours') >= config_int('ai_daily_limit', 30) then
    return jsonb_build_object('error', 'daily');
  end if;
  reason := ai_allowed(cid, feature);
  if reason <> 'ok' then return jsonb_build_object('plus', reason); end if;
  insert into ai_usage (user_id, child_id, feature) values (uid, cid, feature) returning id into new_id;
  return jsonb_build_object('id', new_id);
end;
$$;
revoke execute on function public.start_ai(uuid, text) from public, anon;
grant execute on function public.start_ai(uuid, text) to authenticated;

-- Records the tokens used. charged = false when Claude was never asked, so the request doesn't count.
create or replace function public.finish_ai(usage_id bigint, in_tokens int, out_tokens int, charged boolean)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if charged then
    update ai_usage set input_tokens = greatest(in_tokens, 0), output_tokens = greatest(out_tokens, 0)
    where id = usage_id and user_id = auth.uid();
  else
    delete from ai_usage where id = usage_id and user_id = auth.uid() and input_tokens = 0;
  end if;
end;
$$;
revoke execute on function public.finish_ai(bigint, int, int, boolean) from public, anon;
grant execute on function public.finish_ai(bigint, int, int, boolean) to authenticated;

-- The app no longer writes usage itself.
drop policy if exists "log own ai usage" on public.ai_usage;

-- =====================================================================
-- 6. Uploads: file types, storage allowance, real file types, themes
-- =====================================================================

update storage.buckets set allowed_mime_types = array['image/*', 'video/*', 'audio/*'] where id = 'media';
update storage.buckets set allowed_mime_types = array['image/*', 'video/*'] where id = 'letters';

-- True while a nest is under its storage allowance; otherwise says so.
create or replace function public.nest_has_room(folder text)
returns boolean language plpgsql stable security definer set search_path = public, storage as $$
declare
  used bigint;
  allowed_gb numeric;
begin
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0) into used
  from storage.objects o
  where o.bucket_id in ('media', 'letters') and o.name like folder || '/%';
  allowed_gb := coalesce(
    (select (value ->> (case when child_has_plus(folder::uuid) then 'plus' else 'free' end))::numeric from app_config where key = 'storage_gb'),
    25);
  if used >= allowed_gb * 1024 * 1024 * 1024 then
    raise exception 'This nest has used all % GB of its storage space.', allowed_gb;
  end if;
  return true;
end;
$$;

drop policy if exists "editors upload media" on storage.objects;
create policy "editors upload media" on storage.objects for insert
  with check (
    bucket_id = 'media'
    and public.can_edit_child(((storage.foldername(name))[1])::uuid)
    and public.nest_has_room((storage.foldername(name))[1])
  );

drop policy if exists "writer adds letter photos" on storage.objects;
create policy "writer adds letter photos" on storage.objects for insert
  with check (bucket_id = 'letters' and exists (
    select 1 from public.future_letters l
    where l.id::text = (storage.foldername(name))[2] and l.author_id = auth.uid()
      and l.child_id::text = (storage.foldername(name))[1]
  ) and public.nest_has_room((storage.foldername(name))[1]));

-- 8. A file belongs to a moment only if it's in that child's folder and is really that kind of file.
create or replace function public.media_file_ok(cid uuid, path text, kind text)
returns boolean language sql stable security definer set search_path = public, storage as $$
  select path is null or (
    path like cid::text || '/%'
    and position('..' in path) = 0
    and exists (
      select 1 from storage.objects o
      where o.bucket_id = 'media' and o.name = path
        and coalesce(o.metadata ->> 'mimetype', '') like case kind
          when 'photo' then 'image/%'
          when 'video' then 'video/%'
          when 'audio' then 'audio/%'
          else '%' end
    )
  );
$$;

create or replace function public.check_milestone_files()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.media_path is not null
     and (tg_op = 'INSERT' or new.media_path is distinct from old.media_path or new.media_type is distinct from old.media_type or new.child_id is distinct from old.child_id)
     and not media_file_ok(new.child_id, new.media_path, new.media_type) then
    raise exception 'That photo or video couldn''t be saved. Please try adding it again.';
  end if;
  if new.voice_path is not null
     and (tg_op = 'INSERT' or new.voice_path is distinct from old.voice_path or new.child_id is distinct from old.child_id)
     and not media_file_ok(new.child_id, new.voice_path, 'audio') then
    raise exception 'That voice note couldn''t be saved. Please try recording it again.';
  end if;
  return new;
end;
$$;
drop trigger if exists milestones_check_files on public.milestones;
create trigger milestones_check_files before insert or update on public.milestones
  for each row execute function public.check_milestone_files();

create or replace function public.check_extra_media_file()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not media_file_ok(new.child_id, new.media_path, new.media_type) then
    raise exception 'That photo or video couldn''t be saved. Please try adding it again.';
  end if;
  return new;
end;
$$;
drop trigger if exists milestone_media_check_file on public.milestone_media;
create trigger milestone_media_check_file before insert or update on public.milestone_media
  for each row execute function public.check_extra_media_file();

create or replace function public.check_child_avatar()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.avatar_path is not null
     and (tg_op = 'INSERT' or new.avatar_path is distinct from old.avatar_path)
     and not media_file_ok(new.id, new.avatar_path, 'photo') then
    raise exception 'That photo couldn''t be saved. Please try again.';
  end if;
  return new;
end;
$$;
drop trigger if exists children_check_avatar on public.children;
create trigger children_check_avatar before insert or update on public.children
  for each row execute function public.check_child_avatar();

-- Reading a file also requires it to be in the folder of the moment or child that uses it.
drop policy if exists "members read media" on storage.objects;
create policy "members read media" on storage.objects for select
  using (
    bucket_id = 'media' and (
      public.can_edit_child(((storage.foldername(name))[1])::uuid)
      or exists (select 1 from public.milestones m where m.media_path = storage.objects.name
                 and m.child_id::text = (storage.foldername(storage.objects.name))[1] and public.can_see_milestone(m.id))
      or exists (select 1 from public.milestones v where v.voice_path = storage.objects.name
                 and v.child_id::text = (storage.foldername(storage.objects.name))[1] and public.can_see_milestone(v.id))
      or exists (select 1 from public.milestone_media x where x.media_path = storage.objects.name
                 and x.child_id::text = (storage.foldername(storage.objects.name))[1] and public.can_see_milestone(x.milestone_id))
      or exists (select 1 from public.children c where c.avatar_path = storage.objects.name
                 and c.id::text = (storage.foldername(storage.objects.name))[1] and public.is_child_member(c.id))
    )
  );

-- Color themes beyond the free ones need Plus (the app checks this too).
create or replace function public.check_theme_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.theme is distinct from old.theme
     and not child_has_plus(new.id)
     and not coalesce((select value from app_config where key = 'free_themes') ? new.theme, new.theme = '') then
    raise exception 'PLUS_REQUIRED:theme More color themes are part of EverNest Plus.';
  end if;
  return new;
end;
$$;
drop trigger if exists children_theme_limit on public.children;
create trigger children_theme_limit before update of theme on public.children
  for each row execute function public.check_theme_limit();

-- =====================================================================
-- 7. One subscription covers the family, not everyone
-- =====================================================================

-- How many other parents share a nest with this person.
create or replace function public.plus_partner_count(sub uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(distinct b.user_id)::int
  from child_members a
  join child_members b on b.child_id = a.child_id and b.role in ('owner', 'coparent') and b.user_id <> sub
  where a.user_id = sub and a.role in ('owner', 'coparent');
$$;

-- A subscription covers its owner, and also the other parents in their nests while there are
-- no more than 3 of them (plus_partners in app_config).
create or replace function public.has_plus(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not paywall_live()
    or has_own_subscription(uid)
    or exists (
      select 1 from child_members a
      join child_members b on b.child_id = a.child_id and b.role in ('owner', 'coparent') and b.user_id <> uid
      where a.user_id = uid and a.role in ('owner', 'coparent')
        and has_own_subscription(b.user_id)
        and plus_partner_count(b.user_id) <= config_int('plus_partners', 3)
    );
$$;

-- A nest has Plus when its owner subscribes, or a co-parent whose subscription isn't spread too wide.
create or replace function public.child_has_plus(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not paywall_live()
    or exists (
      select 1 from child_members m
      where m.child_id = cid and m.role in ('owner', 'coparent') and has_own_subscription(m.user_id)
        and (m.role = 'owner' or plus_partner_count(m.user_id) <= config_int('plus_partners', 3))
    );
$$;

notify pgrst, 'reload schema';
