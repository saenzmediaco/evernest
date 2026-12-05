/** EverNest "Contact Sheet in color": bright cool paper, black ink, one bold color per kind of moment. */
export const colors = {
  cream: '#F3F5FF',
  paper: '#FFFFFF',
  paperWarm: '#E9EDFF',
  ink: '#111111',
  muted: '#575B6B',
  tabIdle: '#575B6B',
  sage: '#2F5BD3',
  sageDark: '#1F43A8',
  sageSoft: '#DCE5FA',
  sageDisabled: '#A9B8E6',
  line: '#D3D8EA',
  lineSoft: '#E4E8F5',
  dashed: '#C8432A',
  clay: '#A8341F',
  peach: '#FFE3DA',
  coral: '#C8432A',
  danger: '#B42318',
};

/** One color per kind of moment: fill (with readable text on it), text-on-paper, and a soft tint. */
export const categoryColors: Record<string, { fill: string; onFill: string; text: string; soft: string }> = {
  Firsts: { fill: '#C8432A', onFill: '#FFFFFF', text: '#A8341F', soft: '#FFE3DA' },
  Growth: { fill: '#2F5BD3', onFill: '#FFFFFF', text: '#2F5BD3', soft: '#DCE5FA' },
  Feeding: { fill: '#F2B729', onFill: '#111111', text: '#7A5600', soft: '#FCEFC7' },
  Health: { fill: '#0F7A6B', onFill: '#FFFFFF', text: '#0E6B5E', soft: '#D3F0EA' },
  Other: { fill: '#7C4DCC', onFill: '#FFFFFF', text: '#7C4DCC', soft: '#EAE0F8' },
};

export function categoryColor(category: string) {
  return categoryColors[category] ?? categoryColors.Other;
}

export const tones = ['#FFE3DA', '#DCE5FA', '#FCEFC7', '#D3F0EA', '#EAE0F8', '#FFC9D6'];

export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  heading: 'BricolageGrotesque_600SemiBold',
  body: 'BricolageGrotesque_400Regular',
  bodySemi: 'BricolageGrotesque_600SemiBold',
  bodyBold: 'BricolageGrotesque_700Bold',
  hand: 'BricolageGrotesque_600SemiBold',
};

export function toneFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return tones[Math.abs(h) % tones.length];
}
