-- EverNest database schema
-- Run this once in Supabase: SQL Editor -> New Query -> paste -> Run

-- 1. Tables
create table children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  birthdate date,
  created_at timestamp with time zone default now()
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references children(id) on delete cascade,
  storage_path text not null,
  caption text,
  taken_at date,
  created_at timestamp with time zone default now()
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references children(id) on delete cascade,
  content text not null,
  created_at timestamp with time zone default now()
);

create table stories (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references children(id) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamp with time zone default now()
);

-- 2. Turn on Row Level Security
alter table children enable row level security;
alter table photos enable row level security;
alter table notes enable row level security;
alter table stories enable row level security;

-- 3. Policies: a parent can only touch their own data
create policy "Parents manage their own children"
  on children
  for all
  using (auth.uid() = parent_id)
  with check (auth.uid() = parent_id);

create policy "Parents manage their own children's photos"
  on photos
  for all
  using (
    exists (select 1 from children where children.id = photos.child_id and children.parent_id = auth.uid())
  )
  with check (
    exists (select 1 from children where children.id = photos.child_id and children.parent_id = auth.uid())
  );

create policy "Parents manage their own children's notes"
  on notes
  for all
  using (
    exists (select 1 from children where children.id = notes.child_id and children.parent_id = auth.uid())
  )
  with check (
    exists (select 1 from children where children.id = notes.child_id and children.parent_id = auth.uid())
  );

create policy "Parents manage their own children's stories"
  on stories
  for all
  using (
    exists (select 1 from children where children.id = stories.child_id and children.parent_id = auth.uid())
  )
  with check (
    exists (select 1 from children where children.id = stories.child_id and children.parent_id = auth.uid())
  );
