'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Child } from '@/types/child';
import AddChildForm from '@/components/AddChildForm';
import ChildList from '@/components/ChildList';

export default function DashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [children, setChildren] = useState<Child[]>([]);

  const loadChildren = useCallback(async () => {
    const { data } = await supabase
      .from('children')
      .select('*')
      .order('created_at', { ascending: false });

    setChildren(data ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
    loadChildren();
  }, [loadChildren]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your EverNest Dashboard</h1>
        <button
          onClick={handleLogout}
          className="rounded border px-4 py-2 hover:bg-gray-50"
        >
          Log out
        </button>
      </div>

      {email && <p className="text-gray-600">Logged in as {email}</p>}

      <AddChildForm onAdded={loadChildren} />

      <div>
        <h2 className="mb-2 font-semibold">Your children</h2>
        <ChildList children={children} />
      </div>
    </main>
  );
}