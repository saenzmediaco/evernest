'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Child } from '@/types/child';
import { Photo } from '@/types/photo';
import { Note } from '@/types/note';
import { Story } from '@/types/story';
import PhotoUpload from '@/components/PhotoUpload';
import PhotoGrid from '@/components/PhotoGrid';
import AddNoteForm from '@/components/AddNoteForm';
import NoteList from '@/components/NoteList';
import StoryGenerator from '@/components/StoryGenerator';
import StoryList from '@/components/StoryList';

export default function ChildDetailPage() {
  const params = useParams();
  const childId = params.childId as string;

  const [child, setChild] = useState<Child | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [stories, setStories] = useState<Story[]>([]);

  const loadPhotos = useCallback(async () => {
    const { data } = await supabase
      .from('photos')
      .select('*')
      .eq('child_id', childId)
      .order('created_at', { ascending: false });
    setPhotos(data ?? []);
  }, [childId]);

  const loadNotes = useCallback(async () => {
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('child_id', childId)
      .order('created_at', { ascending: false });
    setNotes(data ?? []);
  }, [childId]);

  const loadStories = useCallback(async () => {
    const { data } = await supabase
      .from('stories')
      .select('*')
      .eq('child_id', childId)
      .order('created_at', { ascending: false });
    setStories(data ?? []);
  }, [childId]);

  useEffect(() => {
    supabase
      .from('children')
      .select('*')
      .eq('id', childId)
      .single()
      .then(({ data }) => setChild(data));

    loadPhotos();
    loadNotes();
    loadStories();
  }, [childId, loadPhotos, loadNotes, loadStories]);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-8 p-8">
      <h1 className="text-2xl font-bold">{child?.name ?? 'Loading...'}</h1>

      <div>
        <h2 className="mb-2 font-semibold">Add a photo</h2>
        <PhotoUpload childId={childId} onUploaded={loadPhotos} />
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Photos</h2>
        <PhotoGrid photos={photos} />
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Add a note</h2>
        <AddNoteForm childId={childId} onAdded={loadNotes} />
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Notes</h2>
        <NoteList notes={notes} />
      </div>

      <div>
        <h2 className="mb-2 font-semibold">AI Story</h2>
        <StoryGenerator
          childId={childId}
          childName={child?.name ?? ''}
          notes={notes.map((n) => n.content)}
          onSaved={loadStories}
        />
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Saved stories</h2>
        <StoryList stories={stories} />
      </div>
    </main>
  );
}
