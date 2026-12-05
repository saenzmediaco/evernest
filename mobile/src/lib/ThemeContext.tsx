import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { CATEGORY_COLORS, schemeById, TONES, VIVID_CATEGORY_COLORS, VIVID_TONES, type CategoryColor, type Mode, type Palette, type Scheme } from '../themes';

/** Light, dark, or follow the phone. Saved on this phone only. */
export type Appearance = 'system' | 'light' | 'dark';
const APPEARANCE_KEY = 'evernest.appearance';

type Theme = {
  colors: Palette;
  mode: Mode;
  scheme: Scheme;
  appearance: Appearance;
  setAppearance: (a: Appearance) => void;
  categoryColor: (category: string) => CategoryColor;
  toneFor: (id: string) => string;
};

const Ctx = createContext<Theme | null>(null);

function hash(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function ThemeProvider({ schemeId, children }: { schemeId: string | null | undefined; children: ReactNode }) {
  const system = useColorScheme();
  const [appearance, setAppearanceState] = useState<Appearance>('system');

  useEffect(() => {
    AsyncStorage.getItem(APPEARANCE_KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark' || v === 'system') setAppearanceState(v);
      })
      .catch(() => {});
  }, []);

  const setAppearance = useCallback((a: Appearance) => {
    setAppearanceState(a);
    AsyncStorage.setItem(APPEARANCE_KEY, a).catch(() => {});
  }, []);

  const value = useMemo<Theme>(() => {
    const mode: Mode = appearance === 'system' ? (system === 'dark' ? 'dark' : 'light') : appearance;
    const scheme = schemeById(schemeId);
    const vivid = scheme.categories === 'vivid';
    const cats = (vivid ? VIVID_CATEGORY_COLORS : CATEGORY_COLORS)[mode];
    const tones = (vivid ? VIVID_TONES : TONES)[mode];
    return {
      colors: scheme[mode],
      mode,
      scheme,
      appearance,
      setAppearance,
      categoryColor: (c: string) => cats[c] ?? cats.Other,
      toneFor: (id: string) => tones[hash(id) % tones.length],
    };
  }, [appearance, system, schemeId, setAppearance]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(Ctx);
  if (!t) throw new Error('useTheme must be used inside ThemeProvider');
  return t;
}

/** Styles that follow the current color scheme: `const useStyles = makeStyles((colors) => ({ ... }))`. */
type StyleInput = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<T extends StyleInput>(build: (colors: Palette, mode: Mode) => T) {
  const cache = new WeakMap<Palette, Readonly<T>>();
  return function useStyles(): Readonly<T> {
    const { colors, mode } = useTheme();
    return useMemo(() => {
      const hit = cache.get(colors);
      if (hit) return hit;
      const made = StyleSheet.create(build(colors, mode));
      cache.set(colors, made);
      return made;
    }, [colors, mode]);
  };
}
