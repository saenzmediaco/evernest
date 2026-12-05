/** EverNest "Contact Sheet in color": neutral misty paper, deep ink, teal accent, one bold color per kind of moment. */
export const colors = {
  cream: '#F4F6F5',
  paper: '#FFFFFF',
  paperWarm: '#E6ECEA',
  ink: '#1A2120',
  muted: '#5B6663',
  tabIdle: '#5B6663',
  sage: '#0F766E',
  sageDark: '#0B5A54',
  sageSoft: '#D5EFEC',
  sageDisabled: '#9CCFC9',
  line: '#D5DDDA',
  lineSoft: '#E6ECEA',
  dashed: '#6F7D79',
  clay: '#0E1413',
  peach: '#E6ECEA',
  coral: '#1A2120',
  danger: '#B42318',
};

/** One color per kind of moment: fill (with readable text on it), text-on-paper, and a soft tint. */
export const categoryColors: Record<string, { fill: string; onFill: string; text: string; soft: string }> = {
  Firsts: { fill: '#F6C445', onFill: '#1A2120', text: '#7A5A00', soft: '#FDF0C8' },
  Growth: { fill: '#5BAE6A', onFill: '#1A2120', text: '#2E7A3C', soft: '#DFF2E2' },
  Feeding: { fill: '#F29B5C', onFill: '#1A2120', text: '#9A4B14', soft: '#FDE6D6' },
  Health: { fill: '#5AAEE0', onFill: '#1A2120', text: '#1D6A99', soft: '#DDEFFA' },
  Other: { fill: '#A99BD8', onFill: '#1A2120', text: '#5E4FA0', soft: '#ECE8F8' },
};

export function categoryColor(category: string) {
  return categoryColors[category] ?? categoryColors.Other;
}

export const tones = ['#FDF0C8', '#DFF2E2', '#FDE6D6', '#DDEFFA', '#ECE8F8', '#D5EFEC'];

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
