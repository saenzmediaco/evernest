-- EverNest step 4: letters to the future and sharing a moment with chosen people.
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Run 002 and 003 first.
-- It only adds things and is safe to run more than once.

-- =====================================================================
-- Family last name, for "The Saenz Nest"
-- =====================================================================
alter table public.children add column if not exists family_name text not null default '';
do $$ begin
  alter table public.children add constraint children_family_name_length check (char_length(family_name) <= 60);
exception when duplicate_object then null; end $$;

-- =====================================================================
-- Letters to the future
-- =====================================================================
-- Anyone in a nest (parents and family) can write a letter to the child.
-- It stays sealed until its open date: before then only the writer can read it.
-- After it opens, parents can read it, and family too if the writer chose that.
create table if not exists public.future_letters (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 20000),
  open_on date not null,
  audience text not null default 'parents' check (audience in ('parents', 'family')),
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists future_letters_by_child on public.future_letters (child_id, open_on);
alter table public.future_letters enable row level security;

drop policy if exists "read own letters, or opened ones" on public.future_letters;
create policy "read own letters, or opened ones" on public.future_letters for select
  using (
    author_id = auth.uid()
    or (
      open_on <= current_date
      and public.is_child_member(child_id)
      and (audience = 'family' or public.can_edit_child(child_id))
    )
  );
drop policy if exists "members write letters" on public.future_letters;
create policy "members write letters" on public.future_letters for insert
  with check (author_id = auth.uid() and public.is_child_member(child_id) and open_on > current_date);
drop policy if exists "writer edits own letter" on public.future_letters;
create policy "writer edits own letter" on public.future_letters for update
  using (author_id = auth.uid()) with check (author_id = auth.uid() and public.is_child_member(child_id));
drop policy if exists "writer deletes own letter" on public.future_letters;
create policy "writer deletes own letter" on public.future_letters for delete using (author_id = auth.uid());

drop trigger if exists future_letters_touch on public.future_letters;
create trigger future_letters_touch before update on public.future_letters
  for each row execute function public.touch_updated_at();

-- Sealed letters others can know about (who wrote one and when it opens), never what it says.
create or replace function public.sealed_letters(cid uuid)
returns table (id uuid, author_id uuid, open_on date, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.author_id, l.open_on, l.created_at
  from future_letters l
  where l.child_id = cid
    and l.open_on > current_date
    and public.is_child_member(cid)
    and (l.audience = 'family' or public.can_edit_child(cid) or l.author_id = auth.uid())
  order by l.open_on;
$$;
grant execute on function public.sealed_letters(uuid) to authenticated;

-- Letter photos live in their own private bucket as <child id>/<letter id>/<file>,
-- so they follow the letter's own rules (sealed until it opens).
insert into storage.buckets (id, name, public, file_size_limit)
values ('letters', 'letters', false, 20971520)
on conflict (id) do update set public = false;

drop policy if exists "read letter photos" on storage.objects;
create policy "read letter photos" on storage.objects for select
  using (bucket_id = 'letters' and exists (
    select 1 from public.future_letters l where l.id::text = (storage.foldername(name))[2]
  ));
drop policy if exists "writer adds letter photos" on storage.objects;
create policy "writer adds letter photos" on storage.objects for insert
  with check (bucket_id = 'letters' and exists (
    select 1 from public.future_letters l
    where l.id::text = (storage.foldername(name))[2] and l.author_id = auth.uid()
      and l.child_id::text = (storage.foldername(name))[1]
  ));
drop policy if exists "writer removes letter photos" on storage.objects;
create policy "writer removes letter photos" on storage.objects for delete
  using (bucket_id = 'letters' and exists (
    select 1 from public.future_letters l
    where l.id::text = (storage.foldername(name))[2] and l.author_id = auth.uid()
  ));

-- =====================================================================
-- Share a moment with chosen people
-- =====================================================================
-- A moment can now be for the whole family, just parents, or parents plus chosen family members.
alter table public.milestones drop constraint if exists milestones_audience_check;
alter table public.milestones add constraint milestones_audience_check check (audience in ('family', 'parents', 'some'));

create table if not exists public.milestone_viewers (
  milestone_id uuid not null references public.milestones (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (milestone_id, user_id)
);
alter table public.milestone_viewers enable row level security;

drop policy if exists "parents and the viewer see the list" on public.milestone_viewers;
create policy "parents and the viewer see the list" on public.milestone_viewers for select
  using (user_id = auth.uid() or public.can_edit_child(public.milestone_child(milestone_id)));
drop policy if exists "parents choose viewers" on public.milestone_viewers;
create policy "parents choose viewers" on public.milestone_viewers for insert
  with check (
    public.can_edit_child(public.milestone_child(milestone_id))
    and exists (select 1 from public.child_members cm where cm.child_id = public.milestone_child(milestone_id) and cm.user_id = milestone_viewers.user_id)
  );
drop policy if exists "parents remove viewers" on public.milestone_viewers;
create policy "parents remove viewers" on public.milestone_viewers for delete
  using (public.can_edit_child(public.milestone_child(milestone_id)));

-- Who can see a moment (used by photos, notes, hearts, albums and people tags too).
create or replace function public.can_see_milestone(mid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from milestones m
    join child_members cm on cm.child_id = m.child_id and cm.user_id = auth.uid()
    where m.id = mid and (
      m.audience = 'family'
      or cm.role in ('owner', 'coparent')
      or (m.audience = 'some' and exists (select 1 from milestone_viewers v where v.milestone_id = m.id and v.user_id = auth.uid()))
    )
  );
$$;

drop policy if exists "members read milestones" on public.milestones;
create policy "members read milestones" on public.milestones for select
  using (public.is_child_member(child_id) and (
    audience = 'family'
    or public.can_edit_child(child_id)
    or (audience = 'some' and exists (select 1 from public.milestone_viewers v where v.milestone_id = milestones.id and v.user_id = auth.uid()))
  ));
