// Shared helpers for EverNest's AI functions (Supabase Edge Functions, Deno).
// Every database read uses the signed-in person's own token, so row level security
// decides what the AI can see: family members never reach "just parents" moments.
import Anthropic from 'npm:@anthropic-ai/sdk@1.17.0';
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0';

export { Anthropic };
export const MODEL = 'claude-haiku-5-5';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

/** The caller's Supabase client and user, or an error response. */
export async function caller(req: Request): Promise<{ db: SupabaseClient; userId: string } | Response> {
  const auth = req.headers.get('Authorization');
  if (!auth) return json({ error: 'Please sign in again.' }, 401);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return json({ error: 'Please sign in again.' }, 401);
  return { db, userId: data.user.id };
}

export function anthropic(): Anthropic | null {
  const key = Deno.env.get('ANTHROPIC_API_KEY');
  return key ? new Anthropic({ apiKey: key }) : null;
}

const PLUS_MESSAGES: Record<string, string> = {
  ask: 'Asking about memories is part of EverNest Plus.',
  story: 'You’ve used this month’s free story help. EverNest Plus makes it unlimited.',
  recap: 'Your free recap is used. EverNest Plus writes one every month.',
};

/**
 * Checks the daily limit and the person's plan, and counts the request before Claude is asked
 * (database step 11: start_ai). Returns the usage id, or the reply to send instead.
 * If the check itself fails, the request is blocked rather than let through.
 * Set the daily limit with ai_daily_limit in the app_config table.
 */
export async function beginAI(db: SupabaseClient, childId: string, feature: 'ask' | 'story' | 'recap'): Promise<{ usageId: number } | Response> {
  const { data, error } = await db.rpc('start_ai', { cid: childId, feature });
  if (error || !data) {
    console.error('start_ai failed', error?.code ?? '', error?.message ?? '');
    return json({ error: 'AI isn’t available right now. Please try again later.' }, 503);
  }
  const out = data as { id?: number; plus?: string; error?: string };
  if (out.plus) return json({ error: PLUS_MESSAGES[feature] ?? 'This is part of EverNest Plus.', plus: out.plus }, 402);
  if (out.error === 'daily') return json({ error: 'You’ve reached today’s AI limit. Try again tomorrow.' }, 429);
  if (out.error === 'access') return json({ error: 'That nest wasn’t found, or you don’t have access to it.' }, 404);
  if (out.error || typeof out.id !== 'number') return json({ error: 'Please sign in again.' }, 401);
  return { usageId: out.id };
}

/** Records what a request used. charged = false when Claude was never asked, so it doesn't count. */
export async function endAI(db: SupabaseClient, usageId: number, usage: { input_tokens?: number; output_tokens?: number } | null, charged = true) {
  await db
    .rpc('finish_ai', { usage_id: usageId, in_tokens: usage?.input_tokens ?? 0, out_tokens: usage?.output_tokens ?? 0, charged })
    .then(() => {}, () => {});
}

export type Child = { id: string; name: string; birthdate: string | null };

export type Memory = {
  id: string;
  title: string;
  category: string;
  happened_on: string;
  story: string;
  place: string;
  audience: string;
  media_type: string | null;
  photos: number;
  people: string[];
  albums: string[];
  notes: string[];
};

const RICH = `id, title, category, happened_on, story, place, audience, media_type,
  milestone_media(id), milestone_people(people(name)), album_items(albums(title)), milestone_notes(body)`;
const BASIC = 'id, title, category, happened_on, story, audience, media_type, milestone_notes(body)';

type Row = Record<string, unknown>;
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : v ? [v as T] : []);

/** Every moment of a child that this person may see, oldest first. Optional date range (YYYY-MM-DD). */
export async function loadMemories(db: SupabaseClient, childId: string, from?: string, to?: string, familyOnly = false): Promise<Memory[]> {
  const run = (cols: string) => {
    let q = db.from('milestones').select(cols).eq('child_id', childId).order('happened_on', { ascending: true }).limit(2000);
    if (from) q = q.gte('happened_on', from);
    if (to) q = q.lte('happened_on', to);
    if (familyOnly) q = q.eq('audience', 'family');
    return q;
  };
  let { data, error } = await run(RICH);
  if (error) ({ data, error } = await run(BASIC)); // before the step 2 database update
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: String(r.id),
    title: String(r.title ?? ''),
    category: String(r.category ?? ''),
    happened_on: String(r.happened_on),
    story: String(r.story ?? ''),
    place: String(r.place ?? ''),
    audience: String(r.audience ?? 'family'),
    media_type: (r.media_type as string) ?? null,
    photos: (r.media_type ? 1 : 0) + list(r.milestone_media).length,
    people: list<{ people: unknown }>(r.milestone_people).flatMap((p) => list<{ name: string }>(p.people).map((x) => x.name)),
    albums: list<{ albums: unknown }>(r.album_items).flatMap((a) => list<{ title: string }>(a.albums).map((x) => x.title)),
    notes: list<{ body: string }>(r.milestone_notes).map((n) => n.body),
  }));
}

export async function loadChild(db: SupabaseClient, childId: string): Promise<Child | null> {
  const { data } = await db.from('children').select('id, name, birthdate').eq('id', childId).maybeSingle();
  return (data as Child) ?? null;
}

function monthsOld(birth: string, at: string): number {
  const [by, bm, bd] = birth.split('-').map(Number);
  const [y, m, d] = at.split('-').map(Number);
  return (y - by) * 12 + (m - bm) - (d < bd ? 1 : 0);
}

export function ageText(birth: string | null, at: string): string {
  if (!birth) return '';
  const months = monthsOld(birth, at);
  if (months < 0) return 'before birth';
  if (months < 1) return 'newborn';
  if (months < 24) return `${months} months old`;
  return `${Math.floor(months / 12)} years ${months % 12} months old`;
}

/** One moment as a compact line of plain facts for the AI to read. */
export function memoryLine(m: Memory, birth: string | null): string {
  const parts = [
    `[${m.id}]`,
    m.happened_on,
    ageText(birth, m.happened_on) ? `(${ageText(birth, m.happened_on)})` : '',
    `kind: ${m.category}`,
    `title: ${m.title}`,
    m.place ? `place: ${m.place}` : '',
    m.people.length ? `with: ${m.people.join(', ')}` : '',
    m.albums.length ? `albums: ${m.albums.join(', ')}` : '',
    m.photos ? `${m.photos} ${m.photos === 1 ? 'photo or video' : 'photos or videos'}` : 'no photo',
    m.audience === 'parents' ? 'visible to parents only' : '',
    m.story ? `story: ${m.story.replace(/\s+/g, ' ').trim()}` : '',
    m.notes.length ? `family notes: ${m.notes.map((n) => n.replace(/\s+/g, ' ').trim()).join(' | ')}` : '',
  ];
  return parts.filter(Boolean).join(' · ');
}

/** The text of the first text block, or ''. Checks stop_reason first. */
export function replyText(msg: Anthropic.Message): { text: string; refused: boolean } {
  if (msg.stop_reason === 'refusal') return { text: '', refused: true };
  const block = msg.content.find((b) => b.type === 'text');
  return { text: block && block.type === 'text' ? block.text : '', refused: false };
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
