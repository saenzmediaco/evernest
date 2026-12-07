import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import OpenAI from 'openai';

// Only signed-in parents can use this, and each use counts toward the same
// AI limits as the phone app (database step 11: start_ai / finish_ai).
export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Story writing isn’t set up.' }, { status: 503 });

  const cookieStore = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // Session refresh happens in middleware; nothing to write here.
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });

  let body: { childId?: unknown; childName?: unknown; notes?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  }
  const childId = typeof body.childId === 'string' ? body.childId : '';
  const childName = typeof body.childName === 'string' ? body.childName.trim().slice(0, 80) : '';
  const notes = Array.isArray(body.notes)
    ? body.notes.filter((n): n is string => typeof n === 'string').slice(0, 50).map((n) => n.slice(0, 1000))
    : [];
  if (!childId || !childName) {
    return NextResponse.json({ error: 'Missing child' }, { status: 400 });
  }

  const { data: started, error: startError } = await supabase.rpc('start_ai', { cid: childId, feature: 'story' });
  const usage = (started ?? {}) as { id?: number; plus?: string; error?: string };
  if (startError || typeof usage.id !== 'number') {
    const status = usage.error === 'daily' ? 429 : usage.plus ? 402 : usage.error === 'access' ? 404 : 503;
    const message =
      status === 429
        ? 'You’ve reached today’s AI limit. Try again tomorrow.'
        : status === 402
          ? 'You’ve used this month’s free story help.'
          : status === 404
            ? 'That child wasn’t found.'
            : 'Story writing isn’t available right now.';
    return NextResponse.json({ error: message }, { status });
  }

  const notesText =
    notes.length > 0 ? notes.map((n) => `- ${n}`).join('\n') : '- (no notes yet, so write something warm and general)';
  const prompt = `Write a warm, heartfelt short story (250-400 words) celebrating a child named ${childName}, based on these parent-written notes:\n${notesText}\n\nWrite it as a gentle narrative a parent could read aloud, not a list or summary.`;

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    });
    await supabase.rpc('finish_ai', {
      usage_id: usage.id,
      in_tokens: completion.usage?.prompt_tokens ?? 0,
      out_tokens: completion.usage?.completion_tokens ?? 0,
      charged: true,
    });
    const story = completion.choices[0]?.message?.content ?? '';
    return NextResponse.json({ story });
  } catch (err) {
    await supabase.rpc('finish_ai', { usage_id: usage.id, in_tokens: 0, out_tokens: 0, charged: false });
    console.error('generate-story failed', err instanceof Error ? err.name : '');
    return NextResponse.json({ error: 'The story couldn’t be written right now. Please try again.' }, { status: 502 });
  }
}
