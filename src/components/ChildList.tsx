import Link from 'next/link';
import { Child } from '@/types/child';

export default function ChildList({ children }: { children: Child[] }) {
  if (children.length === 0) {
    return <p className="text-gray-500">No children added yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {children.map((child) => (
        <li key={child.id}>
          <Link
            href={`/dashboard/children/${child.id}`}
            className="block rounded border p-3 hover:bg-gray-50"
          >
            <p className="font-medium">{child.name}</p>
            {child.birthdate && (
              <p className="text-sm text-gray-500">{child.birthdate}</p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}