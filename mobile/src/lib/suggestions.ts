import type { Category } from './data';
import { monthsBetween, todayISO } from './dates';

/** Common firsts, with the age range when many babies reach them. Used for presets and "Coming up". */
export const FIRSTS: { title: string; category: Category; from: number; to: number; hint: string }[] = [
  { title: 'First smile', category: 'Firsts', from: 1, to: 3, hint: 'often 6 to 12 weeks' },
  { title: 'First laugh', category: 'Firsts', from: 3, to: 5, hint: 'often 3 to 4 months' },
  { title: 'Rolled over', category: 'Growth', from: 4, to: 6, hint: 'often 4 to 6 months' },
  { title: 'First solid food', category: 'Feeding', from: 4, to: 7, hint: 'often 4 to 6 months' },
  { title: 'Sat up on their own', category: 'Growth', from: 6, to: 8, hint: 'often 6 to 8 months' },
  { title: 'First tooth', category: 'Health', from: 6, to: 12, hint: 'often 6 to 12 months' },
  { title: 'First crawl', category: 'Growth', from: 7, to: 10, hint: 'often 7 to 10 months' },
  { title: 'Waved bye-bye', category: 'Firsts', from: 9, to: 12, hint: 'often 9 to 12 months' },
  { title: 'First word', category: 'Firsts', from: 9, to: 14, hint: 'often 9 to 14 months' },
  { title: 'First steps', category: 'Firsts', from: 9, to: 15, hint: 'often 9 to 15 months' },
  { title: 'First birthday', category: 'Firsts', from: 11, to: 12, hint: 'one whole year' },
  { title: 'First haircut', category: 'Firsts', from: 6, to: 36, hint: 'any time' },
];

export const PRESETS = ['First smile', 'First steps', 'First word', 'First tooth', 'First laugh'];

export function categoryForTitle(title: string): Category | null {
  const hit = FIRSTS.find((f) => f.title.toLowerCase() === title.trim().toLowerCase());
  return hit ? hit.category : null;
}

/** Up to four firsts not logged yet that fit the child's age now or soon. */
export function comingUp(birthDate: string, loggedTitles: string[]) {
  const age = monthsBetween(birthDate, todayISO());
  const logged = new Set(loggedTitles.map((t) => t.trim().toLowerCase()));
  return FIRSTS.filter((f) => !logged.has(f.title.toLowerCase()) && f.from <= age + 2 && f.to >= age - 3)
    .sort((a, b) => Math.abs((a.from + a.to) / 2 - age) - Math.abs((b.from + b.to) / 2 - age))
    .slice(0, 4);
}
