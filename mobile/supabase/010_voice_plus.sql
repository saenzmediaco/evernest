-- EverNest step 10: voice notes are part of EverNest Plus.
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.
--
-- Like the other limits, nothing changes until 'paywall_live' is switched on at launch.
-- Voice notes already saved stay, and everyone in the nest can still play them;
-- the free plan just can't add new ones. To give the free plan voice notes again,
-- set "voice" to 1 in the free_limits setting (app_config).

update public.app_config
set value = value || '{"voice": 0}'::jsonb, updated_at = now()
where key = 'free_limits' and not (value ? 'voice');

create or replace function public.check_voice_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.voice_path is not null
     and (tg_op = 'INSERT' or old.voice_path is distinct from new.voice_path)
     and free_limit('voice') <= 0
     and not child_has_plus(new.child_id)
     and not has_plus(auth.uid()) then
    raise exception 'PLUS_REQUIRED:voice Voice notes are part of EverNest Plus.';
  end if;
  return new;
end;
$$;
drop trigger if exists milestones_voice_limit on public.milestones;
create trigger milestones_voice_limit before insert or update of voice_path on public.milestones
  for each row execute function public.check_voice_limit();

notify pgrst, 'reload schema';
