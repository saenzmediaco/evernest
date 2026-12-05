-- EverNest step 2: several photos per moment, people, places, albums and search.
-- Paste this whole file into Supabase: SQL Editor > New query > Run.
-- Run schema.sql first (already done). This file only ADDS things and is safe to run more than once.

-- ---------- Several photos or videos per moment ----------
-- The moment's own media_path stays its cover photo; these are the extra ones.
create table if not exists public.milestone_media (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones (id) on delete cascade,
  child_id uuid not null references public.children (id) on delete cascade,
  media_path text not null,
  media_type text not null check (media_type in ('photo', 'video')),
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists milestone_media_by_milestone on public.milestone_media (milestone_id, position);

-- ---------- Where it happened ----------
alter table public.milestones add column if not exists place text not null default '';

-- ---------- People in a nest (Grandma, Dad, cousin Leo) ----------
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);
create unique index if not exists people_unique_name on public.people (child_id, lower(trim(name)));

create table if not exists public.milestone_people (
  milestone_id uuid not null references public.milestones (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  primary key (milestone_id, person_id)
);
create index if not exists milestone_people_by_person on public.milestone_people (person_id);

-- ---------- Albums ----------
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  kind text not null default 'custom' check (kind in ('custom', 'birthday', 'holiday', 'trip', 'month', 'event', 'firsts', 'family')),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists albums_by_child on public.albums (child_id, created_at desc);

create table if not exists public.album_items (
  album_id uuid not null references public.albums (id) on delete cascade,
  milestone_id uuid not null references public.milestones (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (album_id, milestone_id)
);
create index if not exists album_items_by_milestone on public.album_items (milestone_id);

-- ---------- Helpers ----------
create or replace function public.milestone_child(mid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select child_id from milestones where id = mid;
$$;

create or replace function public.album_child(aid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select child_id from albums where id = aid;
$$;

create or replace function public.person_child(pid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select child_id from people where id = pid;
$$;

-- ---------- Access rules ----------
alter table public.milestone_media enable row level security;
alter table public.people enable row level security;
alter table public.milestone_people enable row level security;
alter table public.albums enable row level security;
alter table public.album_items enable row level security;

drop policy if exists "see extra media" on public.milestone_media;
create policy "see extra media" on public.milestone_media for select using (public.can_see_milestone(milestone_id));
drop policy if exists "parents add extra media" on public.milestone_media;
create policy "parents add extra media" on public.milestone_media for insert
  with check (public.can_edit_child(child_id) and public.milestone_child(milestone_id) = child_id);
drop policy if exists "parents remove extra media" on public.milestone_media;
create policy "parents remove extra media" on public.milestone_media for delete using (public.can_edit_child(child_id));

drop policy if exists "members see people" on public.people;
create policy "members see people" on public.people for select using (public.is_child_member(child_id));
drop policy if exists "parents add people" on public.people;
create policy "parents add people" on public.people for insert with check (public.can_edit_child(child_id));
drop policy if exists "parents rename people" on public.people;
create policy "parents rename people" on public.people for update
  using (public.can_edit_child(child_id)) with check (public.can_edit_child(child_id));
drop policy if exists "parents remove people" on public.people;
create policy "parents remove people" on public.people for delete using (public.can_edit_child(child_id));

drop policy if exists "see who is in a moment" on public.milestone_people;
create policy "see who is in a moment" on public.milestone_people for select using (public.can_see_milestone(milestone_id));
drop policy if exists "parents tag people" on public.milestone_people;
create policy "parents tag people" on public.milestone_people for insert
  with check (
    public.can_edit_child(public.milestone_child(milestone_id))
    and public.person_child(person_id) = public.milestone_child(milestone_id)
  );
drop policy if exists "parents untag people" on public.milestone_people;
create policy "parents untag people" on public.milestone_people for delete
  using (public.can_edit_child(public.milestone_child(milestone_id)));

drop policy if exists "members see albums" on public.albums;
create policy "members see albums" on public.albums for select using (public.is_child_member(child_id));
drop policy if exists "parents make albums" on public.albums;
create policy "parents make albums" on public.albums for insert with check (public.can_edit_child(child_id));
drop policy if exists "parents rename albums" on public.albums;
create policy "parents rename albums" on public.albums for update
  using (public.can_edit_child(child_id)) with check (public.can_edit_child(child_id));
drop policy if exists "parents delete albums" on public.albums;
create policy "parents delete albums" on public.albums for delete using (public.can_edit_child(child_id));

-- Family only see album items for moments they are allowed to see.
drop policy if exists "see album items" on public.album_items;
create policy "see album items" on public.album_items for select using (public.can_see_milestone(milestone_id));
drop policy if exists "parents add to albums" on public.album_items;
create policy "parents add to albums" on public.album_items for insert
  with check (
    public.can_edit_child(public.album_child(album_id))
    and public.milestone_child(milestone_id) = public.album_child(album_id)
  );
drop policy if exists "parents take out of albums" on public.album_items;
create policy "parents take out of albums" on public.album_items for delete
  using (public.can_edit_child(public.album_child(album_id)));

-- Extra photos follow the moment's "who can see it" setting, like the cover photo.
drop policy if exists "members read media" on storage.objects;
create policy "members read media" on storage.objects for select
  using (
    bucket_id = 'media' and (
      public.can_edit_child(((storage.foldername(name))[1])::uuid)
      or exists (select 1 from public.milestones m where m.media_path = storage.objects.name and public.can_see_milestone(m.id))
      or exists (select 1 from public.milestone_media x where x.media_path = storage.objects.name and public.can_see_milestone(x.milestone_id))
    )
  );

-- ---------- Search ----------
create index if not exists milestones_search on public.milestones
  using gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(story, '') || ' ' || coalesce(place, '')));

-- Runs as the person searching, so they only ever get moments they are allowed to see.
create or replace function public.search_memories(
  cid uuid,
  q text default '',
  from_date date default null,
  to_date date default null,
  cat text default null,
  person uuid default null,
  album uuid default null
)
returns setof public.milestones
language sql stable security invoker set search_path = public as $$
  with words as (
    select nullif(trim(coalesce(q, '')), '') as q,
           '%' || replace(replace(replace(trim(coalesce(q, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat
  )
  select m.*
  from milestones m, words w
  where m.child_id = cid
    and (cat is null or m.category = cat)
    and (from_date is null or m.happened_on >= from_date)
    and (to_date is null or m.happened_on <= to_date)
    and (person is null or exists (select 1 from milestone_people mp where mp.milestone_id = m.id and mp.person_id = person))
    and (album is null or exists (select 1 from album_items ai where ai.album_id = album and ai.milestone_id = m.id))
    and (
      w.q is null
      or to_tsvector('english', coalesce(m.title, '') || ' ' || coalesce(m.story, '') || ' ' || coalesce(m.place, ''))
         @@ websearch_to_tsquery('english', w.q)
      or m.title ilike w.pat or m.story ilike w.pat or m.place ilike w.pat or m.category ilike w.pat
      or exists (select 1 from milestone_people mp join people p on p.id = mp.person_id
                 where mp.milestone_id = m.id and p.name ilike w.pat)
      or exists (select 1 from milestone_notes n where n.milestone_id = m.id and n.body ilike w.pat)
      or exists (select 1 from album_items ai join albums a on a.id = ai.album_id
                 where ai.milestone_id = m.id and a.title ilike w.pat)
    )
  order by m.happened_on desc, m.created_at desc
  limit 200;
$$;
grant execute on function public.search_memories(uuid, text, date, date, text, uuid, uuid) to authenticated;
