-- EverNest step 9: Songs on repeat (the song a child loved at each age).
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.
--
-- Song details (name, artist, cover art and a 30-second sample) come from Apple's free public
-- music search, which needs no account or key. Nothing is uploaded: only the text and links are saved.

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  artist text not null default '' check (char_length(artist) <= 200),
  -- When it was on repeat. The app shows it as the child's age ("at 8 months").
  heard_on date not null default current_date,
  -- Why it stuck: "the only thing that stopped the car-seat crying".
  note text not null default '' check (char_length(note) <= 2000),
  artwork_url text,
  preview_url text,
  link_url text,
  created_at timestamptz not null default now()
);
create index if not exists songs_child_heard on public.songs (child_id, heard_on desc);

alter table public.songs enable row level security;

drop policy if exists "members see songs" on public.songs;
create policy "members see songs" on public.songs for select using (public.is_child_member(child_id));

drop policy if exists "parents add songs" on public.songs;
create policy "parents add songs" on public.songs for insert with check (public.can_edit_child(child_id));

drop policy if exists "parents edit songs" on public.songs;
create policy "parents edit songs" on public.songs for update
  using (public.can_edit_child(child_id)) with check (public.can_edit_child(child_id));

drop policy if exists "parents remove songs" on public.songs;
create policy "parents remove songs" on public.songs for delete using (public.can_edit_child(child_id));
