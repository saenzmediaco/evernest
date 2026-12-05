// EverNest: permanently delete the signed-in person's account (Apple requires this inside the app).
// POST {} -> { ok: true }
// - Nests they started pass to a co-parent if there is one; otherwise the nest and all its photos,
//   videos, letters and stories are deleted.
// - They are removed from nests they joined. Moments they added to someone else's nest stay with that family.
// - Their letters, hearts, notes, AI usage and profile are deleted, then the sign-in itself.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0';
import { caller, cors, json } from '../_shared/memories.ts';

const BUCKETS = ['media', 'letters', 'photos'];

/** Every file under `prefix` in a bucket, however deep. */
async function listAll(admin: SupabaseClient, bucket: string, prefix: string): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error || !data?.length) break;
    for (const item of data) {
      const path = `${prefix}/${item.name}`;
      if (item.id) out.push(path);
      else out.push(...(await listAll(admin, bucket, path)));
    }
    if (data.length < 1000) break;
  }
  return out;
}

async function removeFolder(admin: SupabaseClient, bucket: string, prefix: string) {
  const files = await listAll(admin, bucket, prefix);
  for (let i = 0; i < files.length; i += 100) await admin.storage.from(bucket).remove(files.slice(i, i + 100));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  const who = await caller(req);
  if (who instanceof Response) return who;
  const { userId } = who;

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  try {
    // 1. Nests this person started: hand to a co-parent, or mark for deletion.
    const { data: owned, error: e1 } = await admin.from('children').select('id').eq('parent_id', userId);
    if (e1) throw e1;
    const toDelete: string[] = [];
    for (const { id } of owned ?? []) {
      const { data: co } = await admin
        .from('child_members')
        .select('user_id, created_at')
        .eq('child_id', id)
        .eq('role', 'coparent')
        .neq('user_id', userId)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (co?.user_id) {
        const { error } = await admin.from('children').update({ parent_id: co.user_id }).eq('id', id);
        if (error) throw error;
        await admin.from('child_members').update({ role: 'owner' }).eq('child_id', id).eq('user_id', co.user_id);
      } else {
        toDelete.push(id);
      }
    }

    // 2. Files: everything in nests being deleted, and the photos in this person's letters.
    for (const id of toDelete) for (const b of BUCKETS) await removeFolder(admin, b, id);
    const { data: letters } = await admin.from('future_letters').select('id, child_id').eq('author_id', userId);
    for (const l of letters ?? []) await removeFolder(admin, 'letters', `${l.child_id}/${l.id}`);

    // 3. Nests with no co-parent go now (their rows cascade).
    if (toDelete.length) {
      const { error } = await admin.from('children').delete().in('id', toDelete);
      if (error) throw error;
    }

    // 4. The sign-in itself. Memberships, letters, hearts, notes, profile and AI usage cascade.
    const { error: e4 } = await admin.auth.admin.deleteUser(userId);
    if (e4) throw e4;
    return json({ ok: true });
  } catch (e) {
    console.error('delete-account failed', userId, e);
    return json({ error: 'We couldn’t delete your account just now. Please try again, or email us and we’ll do it for you.' }, 500);
  }
});
