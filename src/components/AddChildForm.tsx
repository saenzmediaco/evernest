'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function AddChildForm({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data: userData } = await supabase.auth.getUser();
    const parentId = userData.user?.id;

    if (!parentId) {
      setError('Not logged in.');
      setLoading(false);
      return;
    }

    const { error } = await supabase.from('children').insert({
      parent_id: parentId,
      name,
      birthdate: birthdate || null,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setName('');
    setBirthdate('');
    onAdded();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border p-4">
      <h2 className="font-semibold">Add a child</h2>

      <div>
        <label className="block text-sm font-medium">Name</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded border px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Birthdate</label>
        <input
          type="date"
          value={birthdate}
          onChange={(e) => setBirthdate(e.target.value)}
          className="mt-1 w-full rounded border px-3 py-2"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? 'Adding...' : 'Add child'}
      </button>
    </form>
  );
}