import { FREE_SCHEMES } from '../themes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Dialog } from './dialog';
import { useApp } from './AppContext';
import { endPurchases, startPurchases } from './purchases';
import { FREE_LIMITS, getPlan, isPlusError, type PlanInfo, type PlanLimits, type PlanUsage } from './data';

/** videoSeconds: length of a picked clip. adding: how many videos are being added now. themeId: the color theme picked. */
export type PlusOpts = { videoSeconds?: number; adding?: number; themeId?: string };

const PREVIEW_KEY = 'evernest.previewFreePlan';

/** What a person tried to do that may need EverNest Plus. */
export type PlusReason = 'welcome' | 'child' | 'video' | 'video_long' | 'family' | 'letter' | 'story' | 'ask' | 'recap' | 'theme' | 'voice' | 'settings';

type PlanState = {
  info: PlanInfo | null;
  /** Plus features are open. True for everyone until launch, unless previewing the free plan. */
  plus: boolean;
  /** The paywall is on: for real after launch, or while previewing the free plan. */
  active: boolean;
  limits: PlanLimits;
  usage: PlanUsage;
  /** Test mode: act as a free account to try the limits and the Plus screen before launch. */
  previewFree: boolean;
  setPreviewFree: (on: boolean) => void;
  refresh: () => Promise<void>;
  /**
   * True when the action is allowed. Otherwise shows the EverNest Plus screen (to parents)
   * or a short note (to family, who never see a sales screen) and returns false.
   */
  allow: (reason: PlusReason, opts?: PlusOpts) => boolean;
  /** For a caught error: shows the Plus screen and returns true when the error was a Plus limit. */
  handleError: (e: unknown) => boolean;
};

const EMPTY_USAGE: PlanUsage = { children: 0, videos: 0, family: 0, letters: 0, story_month: 0, recaps: 0 };

const WELCOME_KEY = 'evernest.plusWelcomePending';

/** After someone starts their first nest, Home shows the Plus screen once (skippable). */
export async function markWelcomePending() {
  await AsyncStorage.setItem(WELCOME_KEY, '1').catch(() => {});
}

/** True once, if the welcome offer is waiting; clears it. */
export async function takeWelcomePending(): Promise<boolean> {
  const v = await AsyncStorage.getItem(WELCOME_KEY).catch(() => null);
  if (v !== '1') return false;
  await AsyncStorage.removeItem(WELCOME_KEY).catch(() => {});
  return true;
}

const Ctx = createContext<PlanState | null>(null);

export function openPlus(reason: PlusReason) {
  router.push({ pathname: '/plus', params: { reason } });
}

export function PlanProvider({ children: content }: { children: ReactNode }) {
  const { child, children, userId } = useApp();
  const [info, setInfo] = useState<PlanInfo | null>(null);
  const [previewFree, setPreview] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(PREVIEW_KEY)
      .then((v) => setPreview(v === '1'))
      .catch(() => {});
  }, []);

  const childId = child?.id ?? null;
  const refresh = useCallback(async () => {
    const next = userId ? await getPlan(childId).catch(() => null) : null;
    setInfo(next);
  }, [userId, childId]);

  useEffect(() => {
    let active = true;
    (userId ? getPlan(childId).catch(() => null) : Promise.resolve(null)).then((next) => active && setInfo(next));
    return () => {
      active = false;
    };
  }, [userId, childId]);

  // Purchases follow the EverNest account, not the phone.
  useEffect(() => {
    if (userId) startPurchases(userId);
    else endPurchases();
  }, [userId]);

  const setPreviewFree = useCallback((on: boolean) => {
    setPreview(on);
    AsyncStorage.setItem(PREVIEW_KEY, on ? '1' : '0').catch(() => {});
  }, []);

  const value = useMemo<PlanState>(() => {
    const live = !!info?.live;
    const active = live || previewFree;
    // Previewing the free plan: only a real (or TestFlight test) purchase gives Plus, so buying can be tried.
    const plus = previewFree ? !!info?.own : live ? !!info?.plus : true;
    const limits = info?.limits ?? FREE_LIMITS;
    const owned = children.filter((c) => c.role === 'owner').length;
    const usage = { ...EMPTY_USAGE, ...(info?.usage ?? {}), children: Math.max(owned, info?.usage?.children ?? 0) };
    const family = child?.role === 'family';

    const blocked = (reason: PlusReason, opts?: PlusOpts): boolean => {
      switch (reason) {
        case 'child':
          return usage.children >= limits.children;
        case 'video':
          return usage.videos + (opts?.adding ?? 1) > limits.videos;
        case 'video_long':
          return (opts?.videoSeconds ?? 0) > limits.video_seconds;
        case 'family':
          return usage.family >= limits.family;
        case 'letter':
          return usage.letters >= limits.letters;
        case 'story':
          return usage.story_month >= limits.story_month;
        case 'ask':
          return limits.ask <= 0;
        case 'voice':
          return limits.voice <= 0;
        case 'recap':
          return usage.recaps >= limits.recaps;
        case 'theme':
          return !!opts?.themeId && !(FREE_SCHEMES as string[]).includes(opts.themeId);
        default:
          return false;
      }
    };

    const showFor = (reason: PlusReason) => {
      if (family) {
        Dialog.alert('Not turned on for this nest', 'This isn’t part of this nest yet. The parents can turn it on.');
      } else {
        openPlus(reason);
      }
    };

    return {
      info,
      plus,
      active,
      limits,
      usage,
      previewFree,
      setPreviewFree,
      refresh,
      allow: (reason, opts) => {
        if (plus || !blocked(reason, opts)) return true;
        showFor(reason);
        return false;
      },
      handleError: (e) => {
        if (!isPlusError(e)) return false;
        showFor((e.reason as PlusReason) || 'settings');
        refresh();
        return true;
      },
    };
  }, [info, previewFree, children, child?.role, refresh, setPreviewFree]);

  return <Ctx.Provider value={value}>{content}</Ctx.Provider>;
}

export function usePlan(): PlanState {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlan must be used inside PlanProvider');
  return v;
}
