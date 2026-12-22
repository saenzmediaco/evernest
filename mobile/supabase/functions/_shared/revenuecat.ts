// EverNest Plus purchases: reads who has Plus from RevenueCat and records it in public.subscriptions.
// Secrets (Supabase > Edge Functions > Secrets):
//   REVENUECAT_SECRET_KEY   RevenueCat secret API key (starts with sk_), never put in the app
//   REVENUECAT_WEBHOOK_AUTH a long random value, also typed into RevenueCat's webhook "Authorization header"
//   REVENUECAT_ENTITLEMENT  optional, defaults to "plus"
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUserId = (id: unknown): id is string => typeof id === 'string' && UUID.test(id);

export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
}

type Entitlement = { expires_date: string | null; grace_period_expires_date?: string | null; product_identifier: string; purchase_date?: string };
type Sub = { expires_date: string | null; unsubscribe_detected_at: string | null; billing_issues_detected_at?: string | null; store: string; is_sandbox: boolean };
type NonSub = { is_sandbox: boolean; store: string; purchase_date: string };
type Subscriber = {
  entitlements?: Record<string, Entitlement>;
  subscriptions?: Record<string, Sub>;
  non_subscriptions?: Record<string, NonSub[]>;
};

async function fetchSubscriber(userId: string): Promise<Subscriber> {
  const key = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!key) throw new Error('REVENUECAT_SECRET_KEY is not set.');
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`RevenueCat answered ${res.status}.`);
  const body = (await res.json()) as { subscriber?: Subscriber };
  return body.subscriber ?? {};
}

/**
 * Brings one person's row in public.subscriptions in line with RevenueCat.
 * Rows given by hand (source 'gift' or 'promo') are never changed here.
 * Returns true when the person has Plus from a purchase right now.
 */
export async function syncUser(admin: SupabaseClient, userId: string): Promise<boolean> {
  const sub = await fetchSubscriber(userId);
  const name = Deno.env.get('REVENUECAT_ENTITLEMENT') || 'plus';
  const ent = sub.entitlements?.[name];
  const now = Date.now();
  const until = ent ? ent.grace_period_expires_date || ent.expires_date : null;
  const active = !!ent && (until === null || new Date(until).getTime() > now);

  const { data: existing } = await admin.from('subscriptions').select('source').eq('user_id', userId).maybeSingle();
  if (existing && !['apple', 'google', 'lifetime'].includes(existing.source)) return active;

  if (!active || !ent) {
    if (existing) await admin.from('subscriptions').delete().eq('user_id', userId);
    return false;
  }

  const product = ent.product_identifier;
  const s = sub.subscriptions?.[product];
  const one = sub.non_subscriptions?.[product]?.[0];
  const lifetime = !s && (!!one || ent.expires_date === null);
  const store = s?.store ?? one?.store ?? '';
  const row = {
    user_id: userId,
    source: lifetime ? 'lifetime' : store === 'play_store' ? 'google' : 'apple',
    product_id: product,
    store,
    sandbox: !!(s?.is_sandbox ?? one?.is_sandbox),
    expires_at: lifetime ? null : until,
    will_renew: !lifetime && !!s && !s.unsubscribe_detected_at,
    started_at: ent.purchase_date ?? null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await admin.from('subscriptions').upsert(row, { onConflict: 'user_id' });
  if (error) throw error;
  return true;
}
