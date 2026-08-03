import { Note } from '@/types/note';

export default function NoteList({ notes }: { notes: Note[] }) {
  if (notes.length === 0) {
    return <p className="text-gray-500">No notes yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {notes.map((note) => (
        <li key={note.id} className="rounded border p-3 text-sm">
          {note.content}
        </li>
      ))}
    </ul>
  );
}
