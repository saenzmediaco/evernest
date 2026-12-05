-- EverNest step 3: AI assistant and monthly recaps.
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Run 002 first.
-- It only adds things and is safe to run more than once.

-- ---------- AI usage (for fair-use limits now, subscription plans later) ----------
create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  child_id uuid references public.children (id) on delete set null,
  feature text not null check (char_length(feature) between 1 and 40),
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_by_user on public.ai_usage (user_id, created_at desc);
alter table public.ai_usage enable row level security;
drop policy if exists "see own ai usage" on public.ai_usage;
create policy "see own ai usage" on public.ai_usage for select using (user_id = auth.uid());
drop policy if exists "log own ai usage" on public.ai_usage;
create policy "log own ai usage" on public.ai_usage for insert with check (user_id = auth.uid());

-- ---------- Monthly recaps ----------
create table if not exists public.monthly_recaps (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  title text not null default '',
  story text not null default '',
  highlights jsonb not null default '[]'::jsonb,
  moment_ids uuid[] not null default '{}',
  shared_with_family boolean not null default false,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (child_id, month)
);
alter table public.monthly_recaps enable row level security;
drop policy if exists "parents see recaps, family sees shared ones" on public.monthly_recaps;
create policy "parents see recaps, family sees shared ones" on public.monthly_recaps for select
  using (public.can_edit_child(child_id) or (shared_with_family and public.is_child_member(child_id)));
drop policy if exists "parents write recaps" on public.monthly_recaps;
create policy "parents write recaps" on public.monthly_recaps for insert with check (public.can_edit_child(child_id));
drop policy if exists "parents edit recaps" on public.monthly_recaps;
create policy "parents edit recaps" on public.monthly_recaps for update
  using (public.can_edit_child(child_id)) with check (public.can_edit_child(child_id));
drop policy if exists "parents delete recaps" on public.monthly_recaps;
create policy "parents delete recaps" on public.monthly_recaps for delete using (public.can_edit_child(child_id));

drop trigger if exists monthly_recaps_touch on public.monthly_recaps;
create trigger monthly_recaps_touch before update on public.monthly_recaps
  for each row execute function public.touch_updated_at();
