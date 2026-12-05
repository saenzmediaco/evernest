/** EverNest "Contact Sheet in color": soft blush paper, deep ink, rose accent, one bold color per kind of moment. */
export const colors = {
  cream: '#FFF5F7',
  paper: '#FFFFFF',
  paperWarm: '#FFE8EE',
  ink: '#1E1418',
  muted: '#6B5A62',
  tabIdle: '#6B5A62',
  sage: '#C92E63',
  sageDark: '#A3214F',
  sageSoft: '#FFE0EA',
  sageDisabled: '#EFA9C1',
  line: '#F0D5DD',
  lineSoft: '#F8E6EC',
  dashed: '#8A5AD6',
  clay: '#6E3FBF',
  peach: '#EFE5FC',
  coral: '#8A5AD6',
  danger: '#B42318',
};

/** One color per kind of moment: fill (with readable text on it), text-on-paper, and a soft tint. */
export const categoryColors: Record<string, { fill: string; onFill: string; text: string; soft: string }> = {
  Firsts: { fill: '#E8467C', onFill: '#FFFFFF', text: '#B8285A', soft: '#FFE0EA' },
  Growth: { fill: '#9B6BDF', onFill: '#FFFFFF', text: '#7646C2', soft: '#EFE5FC' },
  Feeding: { fill: '#F5A524', onFill: '#1E1418', text: '#8A5A00', soft: '#FFEFD0' },
  Health: { fill: '#4CC3A4', onFill: '#1E1418', text: '#1F7A64', soft: '#DAF5EC' },
  Other: { fill: '#F28C6B', onFill: '#1E1418', text: '#B4512F', soft: '#FFE6DC' },
};

export function categoryColor(category: string) {
  return categoryColors[category] ?? categoryColors.Other;
}

export const tones = ['#FFE0EA', '#EFE5FC', '#FFEFD0', '#DAF5EC', '#FFE6DC', '#FFD9E6'];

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
