/**
 * EverNest color schemes. Each child's nest picks one; each has a light and a dark version.
 * Kinds of moment keep the same colors in every scheme so they mean the same thing everywhere.
 */
export type Palette = {
  cream: string; // page background
  paper: string; // cards
  paperWarm: string; // soft pills and chips
  ink: string;
  muted: string;
  tabIdle: string;
  sage: string; // accent
  sageDark: string;
  sageSoft: string;
  sageDisabled: string;
  onSage: string; // text on the accent
  line: string;
  lineSoft: string;
  dashed: string;
  clay: string;
  peach: string;
  coral: string; // highlight (the + button)
  onCoral: string;
  letter: string; // letter paper
  danger: string;
};

export type CategoryColor = { fill: string; onFill: string; text: string; soft: string };

export type SchemeId = 'evernest' | 'morning' | 'apricot' | 'lavender' | 'sky' | 'sunshine' | 'blossom';
export type Mode = 'light' | 'dark';

export type Scheme = { id: SchemeId; name: string; blurb: string; categories?: 'soft' | 'vivid' | 'natural'; light: Palette; dark: Palette };

const INK = '#3B3530';
const INK2 = '#2E2A33';

export const SCHEMES: Scheme[] = [
  {
    // The EverNest brand colors: ink, sage and one warm orange (the egg in the logo). The default for every nest.
    id: 'evernest',
    name: 'EverNest',
    blurb: 'Ink and orange, bright moments',
    categories: 'natural',
    light: {
      cream: '#F6F7F3', paper: '#FFFFFF', paperWarm: '#ECEFE6', ink: '#1D1D1B', muted: '#5E625B', tabIdle: '#5E625B',
      sage: '#1D1D1B', sageDark: '#000000', sageSoft: '#DDE5D4', sageDisabled: '#A9ADA5', onSage: '#FFFFFF',
      line: '#E3E6DD', lineSoft: '#ECEFE6', dashed: '#8FA083', clay: '#EE6A3C', peach: '#FBE1D6',
      coral: '#EE6A3C', onCoral: '#FFFFFF', letter: '#FFF8EC', danger: '#B42318',
    },
    dark: {
      cream: '#161716', paper: '#202220', paperWarm: '#2A2D29', ink: '#F4F5F0', muted: '#B1B6AC', tabIdle: '#B1B6AC',
      sage: '#C3CFB7', sageDark: '#DCE5D2', sageSoft: '#2E372A', sageDisabled: '#4A5246', onSage: '#1D1D1B',
      line: '#33372F', lineSoft: '#2A2D29', dashed: '#8FA083', clay: '#EE6A3C', peach: '#3D271E',
      coral: '#EE6A3C', onCoral: '#1D1D1B', letter: '#2A2620', danger: '#F97066',
    },
  },
  {
    id: 'morning',
    name: 'Morning light',
    blurb: 'Fresh green and honey',
    categories: 'vivid',
    light: {
      cream: '#F6FCF7', paper: '#FFFFFF', paperWarm: '#E0F3E6', ink: INK2, muted: '#5F6B63', tabIdle: '#5F6B63',
      sage: '#23794A', sageDark: '#1A633B', sageSoft: '#CDEFD9', sageDisabled: '#93CBA8', onSage: '#FFFFFF',
      line: '#D5EBDD', lineSoft: '#E0F3E6', dashed: '#23794A', clay: '#FFB020', peach: '#FFE0D0',
      coral: '#FFC233', onCoral: INK2, letter: '#FFF6D6', danger: '#B42318',
    },
    dark: {
      cream: '#0F1D15', paper: '#16281D', paperWarm: '#1E3427', ink: '#EEF8F1', muted: '#A9C2B2', tabIdle: '#A9C2B2',
      sage: '#5FD08C', sageDark: '#8BE0AC', sageSoft: '#1D4A2F', sageDisabled: '#336447', onSage: '#05200F',
      line: '#2B4636', lineSoft: '#1E3427', dashed: '#5FD08C', clay: '#FFB020', peach: '#4A2A1A',
      coral: '#FFC233', onCoral: INK2, letter: '#2F2A1A', danger: '#F97066',
    },
  },
  {
    id: 'apricot',
    name: 'Apricot',
    blurb: 'Bold orange and sunshine',
    categories: 'vivid',
    light: {
      cream: '#FFF6F0', paper: '#FFFFFF', paperWarm: '#FFE4D1', ink: INK2, muted: '#6E5F5A', tabIdle: '#6E5F5A',
      sage: '#C4400A', sageDark: '#A33506', sageSoft: '#FFD3B8', sageDisabled: '#F2A27E', onSage: '#FFFFFF',
      line: '#F7D9C6', lineSoft: '#FFE4D1', dashed: '#D4460C', clay: '#FF8A3D', peach: '#FFE0D0',
      coral: '#FFC233', onCoral: INK2, letter: '#FFF3DC', danger: '#B42318',
    },
    dark: {
      cream: '#24170F', paper: '#311F15', paperWarm: '#40291B', ink: '#FFF2EA', muted: '#D2B8A8', tabIdle: '#D2B8A8',
      sage: '#FF8A4C', sageDark: '#FFAB7A', sageSoft: '#5A2D14', sageDisabled: '#7A4A2C', onSage: '#2A1206',
      line: '#4D3324', lineSoft: '#40291B', dashed: '#FF8A4C', clay: '#FF8A3D', peach: '#4A2A1A',
      coral: '#FFC233', onCoral: INK2, letter: '#33281A', danger: '#F97066',
    },
  },
  {
    id: 'lavender',
    name: 'Lavender',
    blurb: 'Bright violet and lemon',
    categories: 'vivid',
    light: {
      cream: '#FAF7FF', paper: '#FFFFFF', paperWarm: '#EEE6FF', ink: INK2, muted: '#675F78', tabIdle: '#675F78',
      sage: '#6D3FE6', sageDark: '#5A2FCC', sageSoft: '#E1D5FF', sageDisabled: '#B7A2F2', onSage: '#FFFFFF',
      line: '#E3DAF7', lineSoft: '#EEE6FF', dashed: '#6D3FE6', clay: '#B794FF', peach: '#FFE3EF',
      coral: '#FFD93D', onCoral: INK2, letter: '#FFF8D6', danger: '#B42318',
    },
    dark: {
      cream: '#1B1530', paper: '#251C3F', paperWarm: '#30254F', ink: '#F4F0FF', muted: '#BDB2D9', tabIdle: '#BDB2D9',
      sage: '#B69CFF', sageDark: '#CDBBFF', sageSoft: '#3E2C78', sageDisabled: '#584895', onSage: '#1A0F3A',
      line: '#3E3460', lineSoft: '#30254F', dashed: '#B69CFF', clay: '#B794FF', peach: '#43284A',
      coral: '#FFD93D', onCoral: INK2, letter: '#2F2A1A', danger: '#F97066',
    },
  },
  {
    id: 'sky',
    name: 'Sky',
    blurb: 'Bright blue and sunshine',
    categories: 'vivid',
    light: {
      cream: '#F3F9FF', paper: '#FFFFFF', paperWarm: '#DDEEFF', ink: INK2, muted: '#5C6678', tabIdle: '#5C6678',
      sage: '#0B6FCC', sageDark: '#085BA8', sageSoft: '#CDE6FF', sageDisabled: '#93BFEA', onSage: '#FFFFFF',
      line: '#D4E4F5', lineSoft: '#DDEEFF', dashed: '#0B6FCC', clay: '#38A3FF', peach: '#FFE3DA',
      coral: '#FFD23F', onCoral: INK2, letter: '#FFF8D6', danger: '#B42318',
    },
    dark: {
      cream: '#0F1A2A', paper: '#16243A', paperWarm: '#1E2F4A', ink: '#EEF5FF', muted: '#AFC0D8', tabIdle: '#AFC0D8',
      sage: '#5DB4FF', sageDark: '#8ACBFF', sageSoft: '#173E6B', sageDisabled: '#2D5788', onSage: '#06182C',
      line: '#2B3D58', lineSoft: '#1E2F4A', dashed: '#5DB4FF', clay: '#38A3FF', peach: '#3A2A2A',
      coral: '#FFD23F', onCoral: INK2, letter: '#2F2A1A', danger: '#F97066',
    },
  },
  {
    id: 'sunshine',
    name: 'Sunshine',
    blurb: 'Bold yellow and tangerine',
    categories: 'vivid',
    light: {
      cream: '#FFFCE6', paper: '#FFFFFF', paperWarm: '#FFF0A6', ink: '#2F2A1E', muted: '#6A6250', tabIdle: '#6A6250',
      sage: '#8F6400', sageDark: '#734F00', sageSoft: '#FFE57A', sageDisabled: '#E0C566', onSage: '#FFFFFF',
      line: '#F3E5A8', lineSoft: '#FFF0A6', dashed: '#8F6400', clay: '#FFC80A', peach: '#FFE1CC',
      coral: '#FF9F1C', onCoral: '#2F2A1E', letter: '#FFF6C9', danger: '#B42318',
    },
    dark: {
      cream: '#1F1A08', paper: '#2A230C', paperWarm: '#383010', ink: '#FFF8DC', muted: '#CFC39A', tabIdle: '#CFC39A',
      sage: '#FFD23F', sageDark: '#FFE27A', sageSoft: '#544510', sageDisabled: '#76642A', onSage: '#2A2000',
      line: '#463B16', lineSoft: '#383010', dashed: '#FFD23F', clay: '#FFC80A', peach: '#4A3320',
      coral: '#FF9F1C', onCoral: '#2F2A1E', letter: '#302A14', danger: '#F97066',
    },
  },
  {
    id: 'blossom',
    name: 'Blossom',
    blurb: 'Hot pink and lemon',
    categories: 'vivid',
    light: {
      cream: '#FFF5F9', paper: '#FFFFFF', paperWarm: '#FFE0EC', ink: INK2, muted: '#76606B', tabIdle: '#76606B',
      sage: '#D11E64', sageDark: '#AE1552', sageSoft: '#FFD0E2', sageDisabled: '#F0A0C0', onSage: '#FFFFFF',
      line: '#F6D5E2', lineSoft: '#FFE0EC', dashed: '#D11E64', clay: '#FF5C9E', peach: '#FFE3D6',
      coral: '#FFD93D', onCoral: INK2, letter: '#FFF6D9', danger: '#B42318',
    },
    dark: {
      cream: '#26101A', paper: '#341724', paperWarm: '#441E2F', ink: '#FFEEF5', muted: '#D6B0C1', tabIdle: '#D6B0C1',
      sage: '#FF6FA8', sageDark: '#FF9BC4', sageSoft: '#5E1A38', sageDisabled: '#803653', onSage: '#2C0716',
      line: '#55283B', lineSoft: '#441E2F', dashed: '#FF6FA8', clay: '#FF5C9E', peach: '#4A2420',
      coral: '#FFD93D', onCoral: INK2, letter: '#33281A', danger: '#F97066',
    },
  },
];

export const DEFAULT_SCHEME: SchemeId = 'evernest';

/** Kinds of moment, the same in every scheme. Dark mode keeps the fills and darkens the tints. */
export const CATEGORY_COLORS: Record<Mode, Record<string, CategoryColor>> = {
  light: {
    Firsts: { fill: '#F3D27A', onFill: INK, text: '#8A6410', soft: '#FBEBC0' },
    Growth: { fill: '#A9C3AE', onFill: INK, text: '#4C7055', soft: '#DCE8DE' },
    Feeding: { fill: '#F2BFA8', onFill: INK, text: '#A2553A', soft: '#FBE2D7' },
    Health: { fill: '#B9CCE0', onFill: INK, text: '#3F6688', soft: '#E1EAF3' },
    Other: { fill: '#D3C4E3', onFill: INK, text: '#6D5596', soft: '#EDE6F5' },
  },
  dark: {
    Firsts: { fill: '#F3D27A', onFill: INK, text: '#F3D27A', soft: '#3D3420' },
    Growth: { fill: '#A9C3AE', onFill: INK, text: '#A9C3AE', soft: '#2C3A2F' },
    Feeding: { fill: '#F2BFA8', onFill: INK, text: '#F2BFA8', soft: '#43312A' },
    Health: { fill: '#B9CCE0', onFill: INK, text: '#B9CCE0', soft: '#2B3541' },
    Other: { fill: '#D3C4E3', onFill: INK, text: '#D3C4E3', soft: '#373045' },
  },
};

/** Brighter kind-of-moment colors for the bold schemes. Same hues as the soft set, so meanings carry over. */
export const VIVID_CATEGORY_COLORS: Record<Mode, Record<string, CategoryColor>> = {
  light: {
    Firsts: { fill: '#FFC83D', onFill: INK, text: '#8A5A00', soft: '#FFEDB8' },
    Growth: { fill: '#3FC383', onFill: INK, text: '#1B7A4C', soft: '#CDF2DE' },
    Feeding: { fill: '#FF8A5C', onFill: INK, text: '#B2441A', soft: '#FFDCCD' },
    Health: { fill: '#4DA6FF', onFill: INK, text: '#1C5FA8', soft: '#D3E9FF' },
    Other: { fill: '#B07CFF', onFill: INK, text: '#6A3CC2', soft: '#EADCFF' },
  },
  dark: {
    Firsts: { fill: '#FFC83D', onFill: INK, text: '#FFC83D', soft: '#4A3A10' },
    Growth: { fill: '#3FC383', onFill: INK, text: '#5FD69B', soft: '#163F2B' },
    Feeding: { fill: '#FF8A5C', onFill: INK, text: '#FF9E78', soft: '#4D2414' },
    Health: { fill: '#4DA6FF', onFill: INK, text: '#7ABCFF', soft: '#16334F' },
    Other: { fill: '#B07CFF', onFill: INK, text: '#C59EFF', soft: '#342454' },
  },
};

export const VIVID_TONES: Record<Mode, string[]> = {
  light: ['#FFEDB8', '#CDF2DE', '#FFDCCD', '#D3E9FF', '#EADCFF', '#FFF3C4'],
  dark: ['#4A3A10', '#163F2B', '#4D2414', '#16334F', '#342454', '#3F3412'],
};

export const TONES: Record<Mode, string[]> = {
  light: ['#FBEBC0', '#DCE8DE', '#FBE2D7', '#E1EAF3', '#EDE6F5', '#FFF3D6'],
  dark: ['#3D3420', '#2C3A2F', '#43312A', '#2B3541', '#373045', '#3A3424'],
};

/** Bright kind-of-moment colors for the EverNest brand scheme, to sit with the logo's ink and orange. Same hues as the other sets. */
export const NATURAL_CATEGORY_COLORS: Record<Mode, Record<string, CategoryColor>> = {
  light: {
    Firsts: { fill: '#FFC94D', onFill: '#1D1D1B', text: '#8A5A00', soft: '#FFEDBF' },
    Growth: { fill: '#9ED089', onFill: '#1D1D1B', text: '#3D7A2A', soft: '#DDF0D4' },
    Feeding: { fill: '#FFA77A', onFill: '#1D1D1B', text: '#B2481C', soft: '#FFE1D1' },
    Health: { fill: '#8EC3F2', onFill: '#1D1D1B', text: '#1F5F99', soft: '#DCEBFA' },
    Other: { fill: '#C9B2F5', onFill: '#1D1D1B', text: '#6340B0', soft: '#ECE3FC' },
  },
  dark: {
    Firsts: { fill: '#FFC94D', onFill: '#1D1D1B', text: '#FFC94D', soft: '#43361A' },
    Growth: { fill: '#9ED089', onFill: '#1D1D1B', text: '#A9D896', soft: '#24361F' },
    Feeding: { fill: '#FFA77A', onFill: '#1D1D1B', text: '#FFB08A', soft: '#47291C' },
    Health: { fill: '#8EC3F2', onFill: '#1D1D1B', text: '#9DCBF4', soft: '#1D3247' },
    Other: { fill: '#C9B2F5', onFill: '#1D1D1B', text: '#CDB8F6', soft: '#33294A' },
  },
};

export const NATURAL_TONES: Record<Mode, string[]> = {
  light: ['#FFEDBF', '#DDF0D4', '#FFE1D1', '#DCEBFA', '#ECE3FC', '#FFF4D6'],
  dark: ['#43361A', '#24361F', '#47291C', '#1D3247', '#33294A', '#3A3218'],
};

export function categoryColorsFor(scheme: Scheme, mode: Mode): Record<string, CategoryColor> {
  if (scheme.categories === 'natural') return NATURAL_CATEGORY_COLORS[mode];
  return (scheme.categories === 'vivid' ? VIVID_CATEGORY_COLORS : CATEGORY_COLORS)[mode];
}

export function tonesFor(scheme: Scheme, mode: Mode): string[] {
  if (scheme.categories === 'natural') return NATURAL_TONES[mode];
  return (scheme.categories === 'vivid' ? VIVID_TONES : TONES)[mode];
}

export function schemeById(id: string | null | undefined): Scheme {
  return SCHEMES.find((s) => s.id === id) ?? SCHEMES[0];
}
