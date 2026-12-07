-- EverNest step 12: sizes and interests for each child, so family know what fits and what they love.
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.
-- Everyone in the nest can read these (the existing "members read children" rule);
-- only parents and co-parents can change them (the existing "editors update children" rule).

alter table public.children add column if not exists clothing_size text not null default '';
alter table public.children add column if not exists shoe_size text not null default '';
alter table public.children add column if not exists interests text not null default '';
alter table public.children add column if not exists about_updated_at timestamptz;

-- Keep entries short, so nobody can store a huge blob in them.
alter table public.children drop constraint if exists children_about_lengths;
alter table public.children add constraint children_about_lengths check (
  char_length(clothing_size) <= 40 and char_length(shoe_size) <= 40 and char_length(interests) <= 600
);

notify pgrst, 'reload schema';
