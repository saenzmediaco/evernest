/** EverNest "Contact Sheet": black and white, soft rounded shapes, Inter Tight. */
export const colors = {
  cream: '#F6F6F6',
  paper: '#FFFFFF',
  paperWarm: '#EBEBEB',
  ink: '#0A0A0A',
  muted: '#5C5C5C',
  tabIdle: '#5C5C5C',
  sage: '#0A0A0A',
  sageDark: '#333333',
  sageSoft: '#E6E6E6',
  sageDisabled: '#A3A3A3',
  line: '#D6D6D6',
  lineSoft: '#EBEBEB',
  dashed: '#8A8A8A',
  clay: '#333333',
  peach: '#EBEBEB',
  coral: '#0A0A0A',
  danger: '#B42318',
};

/** Black and white: each kind of moment gets its own shade of gray. */
export const categoryColors: Record<string, { fill: string; onFill: string; text: string; soft: string }> = {
  Firsts: { fill: '#0A0A0A', onFill: '#FFFFFF', text: '#0A0A0A', soft: '#E6E6E6' },
  Growth: { fill: '#3D3D3D', onFill: '#FFFFFF', text: '#3D3D3D', soft: '#EBEBEB' },
  Feeding: { fill: '#6E6E6E', onFill: '#FFFFFF', text: '#555555', soft: '#EFEFEF' },
  Health: { fill: '#A8A8A8', onFill: '#0A0A0A', text: '#555555', soft: '#F2F2F2' },
  Other: { fill: '#D4D4D4', onFill: '#0A0A0A', text: '#555555', soft: '#F4F4F4' },
};

export function categoryColor(category: string) {
  return categoryColors[category] ?? categoryColors.Other;
}

export const tones = ['#E6E6E6', '#EBEBEB', '#EFEFEF', '#F2F2F2', '#E0E0E0', '#F4F4F4'];

export const fonts = {
  display: 'InterTight_800ExtraBold',
  heading: 'InterTight_600SemiBold',
  body: 'InterTight_400Regular',
  bodySemi: 'InterTight_600SemiBold',
  bodyBold: 'InterTight_700Bold',
  hand: 'InterTight_500Medium',
};

export function toneFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return tones[Math.abs(h) % tones.length];
}
