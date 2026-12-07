'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function StoryGenerator({
  childId,
  childName,
  notes,
  onSaved,
}: {
  childId: string;
  childName: string;
  notes: string[];
  onSaved: () => void;
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setGenerating(true);
    setError(null);

    const res = await fetch('/api/generate-story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ childId, childName, notes }),
    });

    const data = await res.json();
    setGenerating(false);

    if (!res.ok) {
      setError(data.error ?? 'Failed to generate story.');
      return;
    }

    setTitle(`${childName}'s Story`);
    setContent(data.story);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    const { error } = await supabase.from('stories').insert({
      child_id: childId,
      title,
      content,
    });

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setTitle('');
    setContent('');
    onSaved();
  }

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <button
        onClick={handleGenerate}
        disabled={generating}
        className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {generating ? 'Generating...' : 'Generate story'}
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {content && (
        <div className="space-y-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded border px-3 py-2 font-medium"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            className="w-full rounded border px-3 py-2"
          />
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded bg-green-700 px-4 py-2 text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save story'}
          </button>
        </div>
      )}
    </div>
  );
}
