-- EverNest step 5: a color scheme for each child's nest.
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.
alter table public.children add column if not exists theme text not null default '';
do $$ begin
  alter table public.children add constraint children_theme_length check (char_length(theme) <= 30);
exception when duplicate_object then null; end $$;
