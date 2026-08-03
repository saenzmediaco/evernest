'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Photo } from '@/types/photo';

export default function PhotoGrid({ photos }: { photos: Photo[] }) {
  // Photos are private, so we can't just use a plain URL.
  // We ask Supabase for a temporary "signed URL" per photo, valid for 1 hour.
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    async function loadUrls() {
      const entries = await Promise.all(
        photos.map(async (photo) => {
          const { data } = await supabase.storage
            .from('photos')
            .createSignedUrl(photo.storage_path, 60 * 60);
          return [photo.id, data?.signedUrl ?? ''] as const;
        })
      );
      setUrls(Object.fromEntries(entries));
    }

    if (photos.length > 0) loadUrls();
  }, [photos]);

  if (photos.length === 0) {
    return <p className="text-gray-500">No photos yet.</p>;
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {photos.map((photo) => (
        <img
          key={photo.id}
          src={urls[photo.id]}
          alt={photo.caption ?? ''}
          className="aspect-square rounded object-cover"
        />
      ))}
    </div>
  );
}