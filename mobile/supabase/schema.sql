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
