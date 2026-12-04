-- EverNest phone app: database setup.
-- Paste this whole file into Supabase: SQL Editor > New query > Run.
-- It is safe to run more than once, and it works alongside the website's
-- schema.sql: it keeps the existing children, photos, notes and stories as they are.

-- ---------- Tables ----------

-- A child whose milestones are logged (same table the website uses).
create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  birthdate date,
  created_at timestamp with time zone default now()
);
alter table public.children alter column parent_id set default auth.uid();

-- Who can see a child's milestones. Ready for co-parents and family (coming in v2).
create table if not exists public.child_members (
  child_id uuid not null references public.children (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'coparent', 'family')),
  created_at timestamptz not null default now(),
  primary key (child_id, user_id)
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  category text not null default 'Firsts',
  happened_on date not null default current_date,
  story text not null default '',
  media_path text,
  media_type text check (media_type in ('photo', 'video')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists milestones_child_date on public.milestones (child_id, happened_on desc);

-- ---------- Helpers ----------

create or replace function public.is_child_member(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from child_members where child_id = cid and user_id = auth.uid());
$$;

create or replace function public.can_edit_child(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from child_members
    where child_id = cid and user_id = auth.uid() and role in ('owner', 'coparent')
  );
$$;

-- The person who creates a child becomes its owner member.
create or replace function public.add_owner_membership()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into child_members (child_id, user_id, role) values (new.id, new.parent_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists children_add_owner on public.children;
create trigger children_add_owner after insert on public.children
  for each row execute function public.add_owner_membership();

-- Children added before this setup get their owner membership too.
insert into public.child_members (child_id, user_id, role)
select id, parent_id, 'owner' from public.children
on conflict do nothing;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists milestones_touch on public.milestones;
create trigger milestones_touch before update on public.milestones
  for each row execute function public.touch_updated_at();

-- ---------- Row level security: only members see a child's data ----------

alter table public.children enable row level security;
alter table public.child_members enable row level security;
alter table public.milestones enable row level security;

drop policy if exists "members read children" on public.children;
create policy "members read children" on public.children for select
  using (parent_id = auth.uid() or public.is_child_member(id));
drop policy if exists "users create own children" on public.children;
create policy "users create own children" on public.children for insert
  with check (parent_id = auth.uid());
drop policy if exists "editors update children" on public.children;
create policy "editors update children" on public.children for update
  using (public.can_edit_child(id)) with check (public.can_edit_child(id));
drop policy if exists "owner deletes children" on public.children;
create policy "owner deletes children" on public.children for delete
  using (parent_id = auth.uid());

drop policy if exists "members read membership" on public.child_members;
create policy "members read membership" on public.child_members for select
  using (public.is_child_member(child_id));

drop policy if exists "members read milestones" on public.milestones;
create policy "members read milestones" on public.milestones for select
  using (public.is_child_member(child_id));
drop policy if exists "editors add milestones" on public.milestones;
create policy "editors add milestones" on public.milestones for insert
  with check (public.can_edit_child(child_id) and created_by = auth.uid());
drop policy if exists "editors update milestones" on public.milestones;
create policy "editors update milestones" on public.milestones for update
  using (public.can_edit_child(child_id)) with check (public.can_edit_child(child_id));
drop policy if exists "editors delete milestones" on public.milestones;
create policy "editors delete milestones" on public.milestones for delete
  using (public.can_edit_child(child_id));

-- ---------- Photo and video storage (private) ----------
-- Files are stored as <child id>/<file name>, so access follows child membership.

insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', false, 52428800)
on conflict (id) do update set public = false;

drop policy if exists "members read media" on storage.objects;
create policy "members read media" on storage.objects for select
  using (bucket_id = 'media' and public.is_child_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "editors upload media" on storage.objects;
create policy "editors upload media" on storage.objects for insert
  with check (bucket_id = 'media' and public.can_edit_child(((storage.foldername(name))[1])::uuid));
drop policy if exists "editors delete media" on storage.objects;
create policy "editors delete media" on storage.objects for delete
  using (bucket_id = 'media' and public.can_edit_child(((storage.foldername(name))[1])::uuid));

-- =====================================================================
-- Version 2: sharing with a co-parent and family, hearts and family notes
-- =====================================================================

-- Who can see a milestone: the whole family, or only parents (owner and co-parents).
alter table public.milestones add column if not exists audience text not null default 'family';
do $$ begin
  alter table public.milestones add constraint milestones_audience_check check (audience in ('family', 'parents'));
exception when duplicate_object then null; end $$;

-- People's display names, shown to others in the same nest.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  updated_at timestamptz not null default now()
);

-- Invite codes. A parent creates one and sends it; the other person types it in the app.
create table if not exists public.child_invites (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  code text not null unique,
  role text not null check (role in ('coparent', 'family')),
  label text not null default '',
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz
);

create table if not exists public.milestone_hearts (
  milestone_id uuid not null references public.milestones (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (milestone_id, user_id)
);

create table if not exists public.milestone_notes (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists milestone_notes_by_milestone on public.milestone_notes (milestone_id, created_at);

-- ---------- Helpers ----------

create or replace function public.is_child_owner(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from child_members where child_id = cid and user_id = auth.uid() and role = 'owner');
$$;

create or replace function public.can_see_milestone(mid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from milestones m
    join child_members cm on cm.child_id = m.child_id and cm.user_id = auth.uid()
    where m.id = mid and (m.audience = 'family' or cm.role in ('owner', 'coparent'))
  );
$$;

create or replace function public.shares_a_child_with(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from child_members a join child_members b on a.child_id = b.child_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- Create an invite code. Owners can invite co-parents and family; co-parents can invite family.
create or replace function public.create_invite(cid uuid, invite_role text, invite_label text default '')
returns public.child_invites language plpgsql security definer set search_path = public as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  new_code text;
  result child_invites;
begin
  if invite_role not in ('coparent', 'family') then raise exception 'Unknown role'; end if;
  if invite_role = 'coparent' and not is_child_owner(cid) then
    raise exception 'Only the parent who started this nest can invite a co-parent';
  end if;
  if not can_edit_child(cid) then raise exception 'Only parents can invite people'; end if;
  loop
    new_code := '';
    for i in 1..6 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from child_invites where code = new_code);
  end loop;
  insert into child_invites (child_id, code, role, label)
  values (cid, new_code, invite_role, coalesce(left(invite_label, 60), ''))
  returning * into result;
  return result;
end;
$$;

-- Join a nest with a code. Returns the child's id.
create or replace function public.join_with_code(invite_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  inv child_invites;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  select * into inv from child_invites
  where code = upper(replace(trim(invite_code), ' ', ''))
  for update;
  if inv.id is null then raise exception 'That code doesn''t match an invite. Check it and try again.'; end if;
  if inv.accepted_by is not null and inv.accepted_by <> auth.uid() then
    raise exception 'That code has already been used. Ask for a new one.';
  end if;
  if inv.expires_at < now() then raise exception 'That code has expired. Ask for a new one.'; end if;
  insert into child_members (child_id, user_id, role) values (inv.child_id, auth.uid(), inv.role)
  on conflict (child_id, user_id) do nothing;
  update child_invites set accepted_by = auth.uid(), accepted_at = coalesce(accepted_at, now()) where id = inv.id;
  return inv.child_id;
end;
$$;

grant execute on function public.create_invite(uuid, text, text) to authenticated;
grant execute on function public.join_with_code(text) to authenticated;

-- ---------- Access rules ----------

alter table public.profiles enable row level security;
alter table public.child_invites enable row level security;
alter table public.milestone_hearts enable row level security;
alter table public.milestone_notes enable row level security;

-- Milestones marked "just parents" are hidden from family members.
drop policy if exists "members read milestones" on public.milestones;
create policy "members read milestones" on public.milestones for select
  using (public.is_child_member(child_id) and (audience = 'family' or public.can_edit_child(child_id)));

drop policy if exists "read profiles in my nests" on public.profiles;
create policy "read profiles in my nests" on public.profiles for select
  using (id = auth.uid() or public.shares_a_child_with(id));
drop policy if exists "write own profile" on public.profiles;
create policy "write own profile" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- The owner can remove people; anyone but the owner can leave.
drop policy if exists "owner removes members or member leaves" on public.child_members;
create policy "owner removes members or member leaves" on public.child_members for delete
  using (role <> 'owner' and (user_id = auth.uid() or public.is_child_owner(child_id)));

drop policy if exists "parents see invites" on public.child_invites;
create policy "parents see invites" on public.child_invites for select using (public.can_edit_child(child_id));
drop policy if exists "parents cancel invites" on public.child_invites;
create policy "parents cancel invites" on public.child_invites for delete using (public.can_edit_child(child_id));

drop policy if exists "see hearts" on public.milestone_hearts;
create policy "see hearts" on public.milestone_hearts for select using (public.can_see_milestone(milestone_id));
drop policy if exists "add own heart" on public.milestone_hearts;
create policy "add own heart" on public.milestone_hearts for insert
  with check (user_id = auth.uid() and public.can_see_milestone(milestone_id));
drop policy if exists "remove own heart" on public.milestone_hearts;
create policy "remove own heart" on public.milestone_hearts for delete using (user_id = auth.uid());

drop policy if exists "see notes" on public.milestone_notes;
create policy "see notes" on public.milestone_notes for select using (public.can_see_milestone(milestone_id));
drop policy if exists "add own note" on public.milestone_notes;
create policy "add own note" on public.milestone_notes for insert
  with check (user_id = auth.uid() and public.can_see_milestone(milestone_id));
drop policy if exists "delete own note or parents tidy up" on public.milestone_notes;
create policy "delete own note or parents tidy up" on public.milestone_notes for delete
  using (
    user_id = auth.uid()
    or exists (select 1 from milestones m where m.id = milestone_id and public.can_edit_child(m.child_id))
  );

-- Photos and videos follow the milestone's "who can see it" setting.
drop policy if exists "members read media" on storage.objects;
create policy "members read media" on storage.objects for select
  using (
    bucket_id = 'media' and (
      public.can_edit_child(((storage.foldername(name))[1])::uuid)
      or exists (select 1 from public.milestones m where m.media_path = storage.objects.name and public.can_see_milestone(m.id))
    )
  );
