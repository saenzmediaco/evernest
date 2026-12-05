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
