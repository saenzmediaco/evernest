// EverNest: called by the app right after a purchase or restore, so Plus turns on at once
// instead of waiting for RevenueCat's webhook. POST {} -> { plus: boolean }
import { caller, cors, json } from '../_shared/memories.ts';
import { adminClient, syncUser } from '../_shared/revenuecat.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  const who = await caller(req);
  if (who instanceof Response) return who;
  try {
    const plus = await syncUser(adminClient(), who.userId);
    return json({ plus });
  } catch (e) {
    console.error('plus-sync', e);
    return json({ error: 'Couldn’t check your purchase just now. It will turn on shortly.' }, 502);
  }
});
