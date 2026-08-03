'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function PhotoUpload({
  childId,
  onUploaded,
}: {
  childId: string;
  onUploaded: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    // Path convention: {childId}/{timestamp}-{filename}
    // The childId folder is what our storage policies check ownership against.
    const path = `${childId}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(path, file);

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { error: insertError } = await supabase.from('photos').insert({
      child_id: childId,
      storage_path: path,
    });

    setUploading(false);
    e.target.value = ''; // reset the file input

    if (insertError) {
      setError(insertError.message);
      return;
    }

    onUploaded();
  }

  return (
    <div className="space-y-2">
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        disabled={uploading}
      />
      {uploading && <p className="text-sm text-gray-500">Uploading...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}