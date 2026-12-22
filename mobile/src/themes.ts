/**
 * EverNest page colors. Every nest has the same look: bright cards in the four brand colors on a soft page.
 * What each child's nest picks is the color of that page. The ids are older theme names, kept because they are
 * saved with each child and checked by the database's free_themes list.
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

export type SchemeId = 'evernest' | 'blossom' | 'sky' | 'sunshine' | 'lavender' | 'apricot' | 'morning';
export type Mode = 'light' | 'dark';

export type Scheme = { id: SchemeId; name: string; blurb: string; light: Palette; dark: Palette };

/** Text on light pages and on the bright cards. */
const NAVY = '#1B2438';

/** A bright card: its color, readable text on it, and a pale tint of it for pictures inside the card. */
export type Bold = { fill: string; on: string; bed: string };

/** The four brand colors as solid cards. The same on every page color, in light and dark. */
export const BOLD = {
  coral: { fill: '#F06455', on: NAVY, bed: '#FFE4DD' },
  yellow: { fill: '#FFBE45', on: NAVY, bed: '#FFF1D2' },
  teal: { fill: '#36A99A', on: NAVY, bed: '#DDF3EE' },
  blue: { fill: '#536ACB', on: '#FFFFFF', bed: '#E6EBFA' },
} satisfies Record<string, Bold>;

/** A light page: `page` is the background, `chip` a deeper step for chips and pills, `line` for hairlines. */
function light(page: string, chip: string, line: string): Palette {
  return {
    cream: page, paper: '#FFFFFF', paperWarm: chip, ink: NAVY, muted: '#4C566B', tabIdle: '#4C566B',
    sage: '#F06455', sageDark: '#A8301F', sageSoft: '#FDE3DC', sageDisabled: '#F4B5AC', onSage: '#FFFFFF',
    line, lineSoft: chip, dashed: '#E9A18C', clay: '#FFBE45', peach: '#FBE1D8',
    coral: '#F06455', onCoral: '#FFFFFF', letter: '#FFFAF2', danger: '#B42318',
  };
}

/** Dark is the same black page for every nest, so the bright cards and photos carry the color. */
const DARK: Palette = {
  cream: '#0F0F10', paper: '#1D1D1F', paperWarm: '#2A2A2D', ink: '#FFFFFF', muted: '#B4B4BA', tabIdle: '#B4B4BA',
  sage: '#FFBE45', sageDark: '#FFCF6E', sageSoft: '#3A311C', sageDisabled: '#6B5528', onSage: NAVY,
  line: '#343438', lineSoft: '#2A2A2D', dashed: '#FFBE45', clay: '#FFBE45', peach: '#3D2B27',
  coral: '#F06455', onCoral: '#FFFFFF', letter: '#242426', danger: '#F97066',
};

export const SCHEMES: Scheme[] = [
  { id: 'evernest', name: 'Soft teal', blurb: 'A pale teal page', light: light('#CFE9E1', '#BBDDD3', '#B3D6CB'), dark: DARK },
  { id: 'blossom', name: 'Soft coral', blurb: 'A pale coral page', light: light('#FFD9CD', '#FBC6B7', '#F5C0B1'), dark: DARK },
  { id: 'sky', name: 'Soft blue', blurb: 'A pale blue page', light: light('#D3E0F8', '#BED0F1', '#B8CAEC'), dark: DARK },
  { id: 'sunshine', name: 'Soft yellow', blurb: 'A pale yellow page', light: light('#FFEDB5', '#FADF93', '#F0D78F'), dark: DARK },
  { id: 'lavender', name: 'Soft lilac', blurb: 'A pale lilac page', light: light('#E3DAF6', '#D2C5EE', '#CCBFE8'), dark: DARK },
  { id: 'apricot', name: 'Soft peach', blurb: 'A pale peach page', light: light('#FFE0BD', '#FACF9F', '#F1C99B'), dark: DARK },
  { id: 'morning', name: 'Soft green', blurb: 'A pale green page', light: light('#DDEBC4', '#CADDA9', '#C3D6A3'), dark: DARK },
];

export const DEFAULT_SCHEME: SchemeId = 'evernest';

/** Page colors on the free plan: soft teal, soft coral and soft blue. The rest need Plus. Keep in step with app_config 'free_themes'. */
export const FREE_SCHEMES: SchemeId[] = ['evernest', 'blossom', 'sky'];

/** Kinds of moment from the official palette, the same on every page color. */
export const CATEGORY_COLORS: Record<Mode, Record<string, CategoryColor>> = {
  light: {
    Firsts: { fill: '#FFBE45', onFill: NAVY, text: '#93600A', soft: '#FFF0CF' },
    Growth: { fill: '#36A99A', onFill: NAVY, text: '#1E7569', soft: '#D9F0EB' },
    Feeding: { fill: '#E9A18C', onFill: NAVY, text: '#B0503C', soft: '#FBE3DA' },
    Health: { fill: '#536ACB', onFill: '#FFFFFF', text: '#3F55B5', soft: '#E2E7F8' },
    Other: { fill: '#A9D5C8', onFill: NAVY, text: '#2E7B6C', soft: '#E4F3EE' },
  },
  dark: {
    Firsts: { fill: '#FFBE45', onFill: NAVY, text: '#FFCF6E', soft: '#3A311C' },
    Growth: { fill: '#36A99A', onFill: NAVY, text: '#62C9B9', soft: '#19332F' },
    Feeding: { fill: '#E9A18C', onFill: NAVY, text: '#F0B6A5', soft: '#3D2B27' },
    Health: { fill: '#536ACB', onFill: '#FFFFFF', text: '#93A4EA', soft: '#262D4A' },
    Other: { fill: '#A9D5C8', onFill: NAVY, text: '#B9E0D5', soft: '#22332F' },
  },
};

export const TONES: Record<Mode, string[]> = {
  light: ['#FFF0CF', '#D9F0EB', '#FBE3DA', '#E2E7F8', '#E4F3EE', '#FFF7E8'],
  dark: ['#3A311C', '#19332F', '#3D2B27', '#262D4A', '#22332F', '#2C2C2E'],
};

export function schemeById(id: string | null | undefined): Scheme {
  return SCHEMES.find((s) => s.id === id) ?? SCHEMES[0];
}
