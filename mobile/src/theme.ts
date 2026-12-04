export const colors = {
  cream: '#FBF7F1',
  paper: '#FFFFFF',
  paperWarm: '#F4ECDF',
  ink: '#2B2622',
  muted: '#6B625A',
  tabIdle: '#7A7068',
  sage: '#4A6B4F',
  sageDark: '#33503A',
  sageSoft: '#E8EFE5',
  sageDisabled: '#A9B5A6',
  line: '#DDD1C3',
  lineSoft: '#EDE3D6',
  dashed: '#C9B9A6',
  clay: '#8A4B2E',
  peach: '#F3D9C8',
  danger: '#A23B2A',
};

export const tones = ['#F3D9C8', '#DCE6D5', '#F1E3B8', '#D9E2EC', '#EBD5DE', '#E5DCCB'];

export const fonts = {
  display: 'Fraunces_600SemiBold',
  body: 'NunitoSans_400Regular',
  bodySemi: 'NunitoSans_600SemiBold',
  bodyBold: 'NunitoSans_700Bold',
  hand: 'Caveat_600SemiBold',
};

export function toneFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return tones[Math.abs(h) % tones.length];
}
