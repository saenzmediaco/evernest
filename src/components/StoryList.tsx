import { Story } from '@/types/story';

export default function StoryList({ stories }: { stories: Story[] }) {
  if (stories.length === 0) {
    return <p className="text-gray-500">No stories saved yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {stories.map((story) => (
        <li key={story.id} className="rounded border p-3">
          <p className="font-medium">{story.title}</p>
          <p className="mt-1 whitespace-pre-line text-sm text-gray-700">
            {story.content}
          </p>
        </li>
      ))}
    </ul>
  );
}
