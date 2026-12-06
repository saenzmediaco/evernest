import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMyName, listMyChildren, type Child } from './data';
import { isConfigured, supabase } from './supabase';
import { clearWidgets } from './widgetSync';

const CURRENT_KEY = 'evernest.currentChildId';

type AppState = {
  /** True until the saved sign-in and the nests have been checked. */
  loading: boolean;
  session: Session | null;
  userId: string | null;
  /** Every nest this person belongs to. */
  children: Child[];
  /** The nest on screen now. */
  child: Child | null;
  selectChild: (id: string) => void;
  /** Reloads the list of nests; pass an id to switch to it afterwards. */
  reloadChildren: (selectId?: string) => Promise<void>;
  myName: string | null;
  setMyNameLocal: (name: string) => void;
  loadError: string | null;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AppState | null>(null);

type Loaded = { list: Child[]; name: string | null; saved: string | null };

async function fetchAll(uid: string): Promise<Loaded> {
  const [list, name, saved] = await Promise.all([listMyChildren(uid), getMyName(uid), AsyncStorage.getItem(CURRENT_KEY)]);
  return { list, name, saved };
}

export function AppProvider({ children: content }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(!isConfigured);
  const [kids, setKids] = useState<Child[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [myName, setMyName] = useState<string | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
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

  const apply = useCallback((data: Loaded, selectId?: string) => {
    setKids(data.list);
    setMyName(data.name);
    const wanted = selectId ?? data.saved;
    const pick = data.list.find((c) => c.id === wanted) ?? data.list[0] ?? null;
    setCurrentId(pick?.id ?? null);
    if (pick) AsyncStorage.setItem(CURRENT_KEY, pick.id).catch(() => {});
    setLoadError(null);
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchAll(userId)
      .then((data) => active && apply(data))
      .catch((e) => active && setLoadError(e instanceof Error ? e.message : String(e)))
      .finally(() => active && setLoadedFor(userId));
    return () => {
      active = false;
    };
  }, [userId, apply]);

  const reloadChildren = useCallback(
    async (selectId?: string) => {
      if (!userId) return;
      try {
        apply(await fetchAll(userId), selectId);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : String(e));
      }
    },
    [userId, apply],
  );

  const selectChild = useCallback((id: string) => {
    setCurrentId(id);
    AsyncStorage.setItem(CURRENT_KEY, id).catch(() => {});
  }, []);

  const value = useMemo<AppState>(
    () => ({
      loading: !sessionReady || (!!userId && loadedFor !== userId),
      session,
      userId,
      children: kids,
      child: kids.find((c) => c.id === currentId) ?? null,
      selectChild,
      reloadChildren,
      myName,
      setMyNameLocal: setMyName,
      loadError,
      signOut: async () => {
        await supabase.auth.signOut();
        clearWidgets();
        setKids([]);
        setCurrentId(null);
        setMyName(null);
        // Forget whose nests were loaded, so signing back in waits for them instead of flashing "Start a nest".
        setLoadedFor(null);
        AsyncStorage.removeItem(CURRENT_KEY).catch(() => {});
      },
    }),
    [sessionReady, userId, loadedFor, session, kids, currentId, selectChild, reloadChildren, myName, loadError],
  );

  return <Ctx.Provider value={value}>{content}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
