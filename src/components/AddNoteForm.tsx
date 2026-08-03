'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function AddNoteForm({
  childId,
  onAdded,
}: {
  childId: string;
  onAdded: () => void;
}) {
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await supabase.from('notes').insert({
      child_id: childId,
      content,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setContent('');
    onAdded();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <textarea
        required
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write a memory or moment worth keeping..."
        className="w-full rounded border px-3 py-2"
        rows={3}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? 'Saving...' : 'Add note'}
      </button>
    </form>
  );
}
