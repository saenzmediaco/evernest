-- EverNest step 13: real purchases for EverNest Plus (App Store, through RevenueCat).
-- Paste this whole file into Supabase: SQL Editor > New query > Run. Safe to run more than once.
--
-- Nothing changes for anyone: the paywall stays off until 'paywall_live' is set to true.
-- Purchases are written to public.subscriptions only by the server functions
-- `plus-sync` and `revenuecat-webhook`, never by the app.

alter table public.subscriptions add column if not exists store text not null default '';
alter table public.subscriptions add column if not exists sandbox boolean not null default false;
alter table public.subscriptions add column if not exists started_at timestamptz;

-- Founding family (lifetime) places left out of 'lifetime_cap' (500). Test purchases don't count.
create or replace function public.lifetime_left()
returns int language sql stable security definer set search_path = public as $$
  select greatest(
    0,
    coalesce((select value::text::int from app_config where key = 'lifetime_cap'), 500)
      - (select count(*) from subscriptions where source = 'lifetime' and not sandbox)::int
  );
$$;
grant execute on function public.lifetime_left() to authenticated;

notify pgrst, 'reload schema';
