// EverNest: RevenueCat calls this whenever a purchase, renewal, cancellation or refund happens.
// Deploy with --no-verify-jwt (RevenueCat has no Supabase sign-in); it checks its own secret instead.
// For every EverNest account named in the event it re-reads that person from RevenueCat and updates
// public.subscriptions, so repeated or out-of-order events always end in the right state.
import { adminClient, isUserId, syncUser } from '../_shared/revenuecat.ts';

function sameSecret(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Use POST.', { status: 405 });
  const secret = Deno.env.get('REVENUECAT_WEBHOOK_AUTH') ?? '';
  const sent = req.headers.get('Authorization') ?? '';
  if (!secret || !(sameSecret(sent, secret) || sameSecret(sent, `Bearer ${secret}`))) {
    return new Response('Not allowed.', { status: 401 });
  }

  let event: Record<string, unknown> = {};
  try {
    event = ((await req.json()) as { event?: Record<string, unknown> }).event ?? {};
  } catch {
    return new Response('Bad request.', { status: 400 });
  }

  const ids = new Set<string>();
  for (const v of [event.app_user_id, event.original_app_user_id, ...(Array.isArray(event.aliases) ? event.aliases : []), ...(Array.isArray(event.transferred_from) ? event.transferred_from : []), ...(Array.isArray(event.transferred_to) ? event.transferred_to : [])]) {
    if (isUserId(v)) ids.add(v);
  }

  const admin = adminClient();
  try {
    for (const id of ids) await syncUser(admin, id);
  } catch (e) {
    // A 500 makes RevenueCat try again later.
    console.error('revenuecat-webhook', event.type, e);
    return new Response('Try again.', { status: 500 });
  }
  return new Response(JSON.stringify({ ok: true, synced: ids.size }), { headers: { 'Content-Type': 'application/json' } });
});
