import { NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: Request) {
  const { childName, notes } = await request.json();

  if (!childName) {
    return NextResponse.json({ error: 'Missing child name' }, { status: 400 });
  }

  const notesText =
    notes && notes.length > 0
      ? notes.map((n: string) => `- ${n}`).join('\n')
      : '- (no notes yet, so write something warm and general)';

  const prompt = `Write a warm, heartfelt short story (250-400 words) celebrating a child named ${childName}, based on these parent-written notes:\n${notesText}\n\nWrite it as a gentle narrative a parent could read aloud, not a list or summary.`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
    });

    const story = completion.choices[0]?.message?.content ?? '';
    return NextResponse.json({ story });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
