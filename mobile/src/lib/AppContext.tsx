import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMyChild, type Child } from './data';
import { isConfigured, supabase } from './supabase';

type AppState = {
  /** True until the saved sign-in and the child have been checked. */
  loading: boolean;
  session: Session | null;
  child: Child | null;
  setChild: (c: Child | null) => void;
  reloadChild: () => Promise<void>;
  loadError: string | null;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(!isConfigured);
  const [child, setChild] = useState<Child | null>(null);
  const [childFor, setChildFor] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured) return;
    // Never wait forever on the saved sign-in: after 8 seconds, show the sign-in screen.
    const timer = setTimeout(() => setSessionReady(true), 8000);
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => {
        clearTimeout(timer);
        setSessionReady(true);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => {
      clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;

  const reloadChild = useCallback(async () => {
    if (!userId) {
      setChild(null);
      return;
    }
    setLoadError(null);
    try {
      setChild(await getMyChild());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e));
    } finally {
      setChildFor(userId);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getMyChild()
      .then((c) => {
        if (!active) return;
        setChild(c);
        setLoadError(null);
      })
      .catch((e) => active && setLoadError(e instanceof Error ? e.message : String(e)))
      .finally(() => active && setChildFor(userId));
    return () => {
      active = false;
    };
  }, [userId]);

  const value = useMemo<AppState>(
    () => ({
      loading: !sessionReady || (!!userId && childFor !== userId),
      session,
      child,
      setChild,
      reloadChild,
      loadError,
      signOut: async () => {
        await supabase.auth.signOut();
        setChild(null);
      },
    }),
    [sessionReady, userId, childFor, session, child, reloadChild, loadError],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
