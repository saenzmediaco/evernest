/** Older single-palette values (kept for reference). Live colors come from src/themes.ts through useTheme(). */
export const colors = {
  cream: '#FFFCF8',
  paper: '#FFFFFF',
  paperWarm: '#F5EFE9',
  ink: '#3B3530',
  muted: '#756B63',
  tabIdle: '#756B63',
  sage: '#5F8268',
  sageDark: '#4C6B54',
  sageSoft: '#DCE8DE',
  sageDisabled: '#B5C8BA',
  line: '#E6DED6',
  lineSoft: '#F5EFE9',
  dashed: '#5F8268',
  clay: '#E5BE5C',
  peach: '#FBE2D7',
  coral: '#F3D27A',
  danger: '#B42318',
};

/** One soft color per kind of moment: fill (with readable text on it), text-on-paper, and a soft tint. */
export const categoryColors: Record<string, { fill: string; onFill: string; text: string; soft: string }> = {
  Firsts: { fill: '#F3D27A', onFill: '#3B3530', text: '#8A6410', soft: '#FBEBC0' },
  Growth: { fill: '#A9C3AE', onFill: '#3B3530', text: '#4C7055', soft: '#DCE8DE' },
  Feeding: { fill: '#F2BFA8', onFill: '#3B3530', text: '#A2553A', soft: '#FBE2D7' },
  Health: { fill: '#B9CCE0', onFill: '#3B3530', text: '#3F6688', soft: '#E1EAF3' },
  Other: { fill: '#D3C4E3', onFill: '#3B3530', text: '#6D5596', soft: '#EDE6F5' },
};

export function categoryColor(category: string) {
  return categoryColors[category] ?? categoryColors.Other;
}

export const tones = ['#FBEBC0', '#DCE8DE', '#FBE2D7', '#E1EAF3', '#EDE6F5', '#FFF3D6'];

/**
 * EverNest type: Apple's system font (SF Pro on iPhone), like the home screen widgets.
 * Spread into a style: `{ ...fonts.display, fontSize: 28 }`. The logo's wordmark is a drawing, so it keeps Outfit.
 */
export const fonts = {
  display: { fontWeight: '700' },
  heading: { fontWeight: '600' },
  body: { fontWeight: '400' },
  bodySemi: { fontWeight: '500' },
  bodyBold: { fontWeight: '600' },
  hand: { fontWeight: '500' },
} as const;

export function toneFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return tones[Math.abs(h) % tones.length];
}

/** One set of corner sizes for the whole app, so every card and button rounds the same way. */
export const radius = { sm: 12, md: 18, lg: 24, pill: 999 } as const;

/** Numbers that line up in columns and don't jiggle when they change. */
export const tabular = { fontVariant: ['tabular-nums'] as ('tabular-nums')[] };

/**
 * Soft, tight layered shadow that lifts a card off the page instead of a border.
 * Spread into a style: `{ ...lift(mode) }`.
 */
export function lift(mode: 'light' | 'dark', strength: 'low' | 'high' = 'low') {
  // Three layers: a hairline contact edge, a tight shadow right under the card, and a wide soft one so it floats.
  if (mode === 'dark') {
    return {
      boxShadow:
        strength === 'high'
          ? '0 0 0 0.5px rgba(255,255,255,0.09), 0 2px 4px rgba(0,0,0,0.35), 0 22px 44px -12px rgba(0,0,0,0.7)'
          : '0 0 0 0.5px rgba(255,255,255,0.07), 0 1px 3px rgba(0,0,0,0.3), 0 12px 28px -10px rgba(0,0,0,0.6)',
    };
  }
  return {
    boxShadow:
      strength === 'high'
        ? '0 0 0 0.5px rgba(41,54,77,0.07), 0 2px 5px rgba(41,54,77,0.08), 0 10px 20px -6px rgba(41,54,77,0.14), 0 28px 52px -16px rgba(41,54,77,0.32)'
        : '0 0 0 0.5px rgba(41,54,77,0.06), 0 1px 3px rgba(41,54,77,0.07), 0 6px 14px -6px rgba(41,54,77,0.12), 0 18px 36px -14px rgba(41,54,77,0.24)',
  };
}

/**
 * A raised, pressable look for solid buttons: a light top edge and a slightly darker bottom edge
 * on the inside, plus a soft shadow in the button's own color underneath.
 */
export function raised(color: string, mode: 'light' | 'dark' = 'light') {
  const glow = /^#[0-9a-fA-F]{6}$/.test(color) ? `${color}${mode === 'dark' ? '66' : '59'}` : 'rgba(41,54,77,0.25)';
  return {
    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.38), inset 0 -2px 0 rgba(0,0,0,0.12), 0 2px 3px rgba(41,54,77,0.12), 0 10px 20px -8px ${glow}`,
  };
}
