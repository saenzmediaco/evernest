-- EverNest step 7: a profile photo for each child.
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.

alter table public.children add column if not exists avatar_path text;

-- Everyone in the nest (parents and family) can see the child's profile photo.
drop policy if exists "members read media" on storage.objects;
create policy "members read media" on storage.objects for select
  using (
    bucket_id = 'media' and (
      public.can_edit_child(((storage.foldername(name))[1])::uuid)
      or exists (select 1 from public.milestones m where m.media_path = storage.objects.name and public.can_see_milestone(m.id))
      or exists (select 1 from public.milestones v where v.voice_path = storage.objects.name and public.can_see_milestone(v.id))
      or exists (select 1 from public.milestone_media x where x.media_path = storage.objects.name and public.can_see_milestone(x.milestone_id))
      or exists (select 1 from public.children c where c.avatar_path = storage.objects.name and public.is_child_member(c.id))
    )
  );
