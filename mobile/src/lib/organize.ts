import type { Album, AlbumKind, Milestone } from './data';
import { fromISODate, monthsBetween } from './dates';

/** A suggested album: the moments that seem to belong together and why. */
export type Suggestion = { key: string; title: string; kind: AlbumKind; reason: string; ids: string[] };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

const DAY = 24 * 60 * 60 * 1000;
const days = (a: string, b: string) => Math.round((fromISODate(a).getTime() - fromISODate(b).getTime()) / DAY);
const words = (m: Milestone) => `${m.title} ${m.story} ${m.place ?? ''}`.toLowerCase();

function thanksgiving(year: number): string {
  const nov1 = new Date(year, 10, 1).getDay();
  const day = 1 + ((4 - nov1 + 7) % 7) + 21;
  return `${year}-11-${String(day).padStart(2, '0')}`;
}

type Holiday = { name: string; words: RegExp; near: (y: number) => [string, number][] };
const HOLIDAYS: Holiday[] = [
  { name: 'Christmas', words: /christmas|xmas|santa/, near: (y) => [[`${y}-12-25`, 5]] },
  { name: 'Halloween', words: /halloween|trick.or.treat|costume/, near: (y) => [[`${y}-10-31`, 3]] },
  { name: 'Thanksgiving', words: /thanksgiving/, near: (y) => [[thanksgiving(y), 2]] },
  { name: 'New Year', words: /new year/, near: (y) => [[`${y}-01-01`, 1]] },
  { name: 'Fourth of July', words: /fourth of july|4th of july|fireworks/, near: (y) => [[`${y}-07-04`, 1]] },
  { name: 'Easter', words: /easter|egg hunt/, near: () => [] },
  { name: 'Hanukkah', words: /hanukkah|chanukah|menorah/, near: () => [] },
  { name: 'Diwali', words: /diwali/, near: () => [] },
  { name: 'Eid', words: /\beid\b/, near: () => [] },
  { name: 'Valentine’s Day', words: /valentine/, near: (y) => [[`${y}-02-14`, 0]] },
];

function isNear(date: string, targets: [string, number][]) {
  return targets.some(([t, within]) => Math.abs(days(date, t)) <= within);
}

/**
 * Looks at dates, words, places and kinds to suggest albums. Nothing is made until a parent approves.
 * `childName`/`birth` are used for birthday albums. Suggestions already covered by an album, or dismissed, are left out.
 */
export function suggestAlbums(moments: Milestone[], albums: Album[], albumItems: Map<string, Set<string>>, dismissed: Set<string>, childName: string, birth: string | null): Suggestion[] {
  const out: Suggestion[] = [];
  const add = (s: Suggestion) => {
    if (s.ids.length < 2 || dismissed.has(s.key)) return;
    const titleTaken = albums.some((a) => a.title.trim().toLowerCase() === s.title.toLowerCase());
    const covered = [...albumItems.values()].some((set) => s.ids.every((id) => set.has(id)));
    if (titleTaken || covered) return;
    out.push(s);
  };
  const sorted = [...moments].sort((a, b) => (a.happened_on < b.happened_on ? -1 : 1));

  // Birthdays: within three days of the birthday, or the word "birthday", grouped by age in years.
  const byBirthday = new Map<number, string[]>();
  for (const m of sorted) {
    const y = fromISODate(m.happened_on).getFullYear();
    let age: number | null = null;
    if (birth) {
      const bd = `${y}${birth.slice(4)}`;
      const n = y - fromISODate(birth).getFullYear();
      if (n >= 1 && Math.abs(days(m.happened_on, bd)) <= 3) age = n;
    }
    if (age === null && /birthday|bday/.test(words(m))) age = birth ? Math.max(1, Math.round(monthsBetween(birth, m.happened_on) / 12)) : 0;
    if (age !== null) byBirthday.set(age, [...(byBirthday.get(age) ?? []), m.id]);
  }
  for (const [age, ids] of byBirthday) {
    const title = age > 0 ? `${childName}’s ${ORDINALS[age - 1] ?? `${age}th`} birthday` : `${childName}’s birthdays`;
    add({ key: `birthday-${age}`, title, kind: 'birthday', reason: 'Moments around the birthday', ids });
  }

  // Holidays: near the date or mentioned by name, one album per holiday per year.
  for (const h of HOLIDAYS) {
    const byYear = new Map<number, string[]>();
    for (const m of sorted) {
      const d = fromISODate(m.happened_on);
      const y = d.getFullYear();
      const hit = h.words.test(words(m)) || isNear(m.happened_on, h.near(y)) || isNear(m.happened_on, h.near(y + 1));
      if (!hit) continue;
      const year = h.name === 'Christmas' || h.name === 'New Year' ? (d.getMonth() === 0 ? y - 1 : y) : y;
      byYear.set(year, [...(byYear.get(year) ?? []), m.id]);
    }
    for (const [year, ids] of byYear) {
      const firstOne = birth && year === Math.min(...byYear.keys()) && fromISODate(birth).getFullYear() <= year;
      add({ key: `holiday-${h.name}-${year}`, title: firstOne ? `${childName}’s first ${h.name}` : `${h.name} ${year}`, kind: 'holiday', reason: `Moments from ${h.name}`, ids });
    }
  }

  // Trips: two or more moments at the same place within two weeks, away from the usual place.
  const placeCounts = new Map<string, number>();
  for (const m of sorted) if (m.place?.trim()) placeCounts.set(m.place.trim().toLowerCase(), (placeCounts.get(m.place.trim().toLowerCase()) ?? 0) + 1);
  const home = [...placeCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const byPlace = new Map<string, Milestone[]>();
  for (const m of sorted) {
    const p = m.place?.trim().toLowerCase();
    if (!p || (p === home && placeCounts.size > 1)) continue;
    byPlace.set(p, [...(byPlace.get(p) ?? []), m]);
  }
  for (const [p, list] of byPlace) {
    let run: Milestone[] = [];
    const flush = () => {
      if (run.length >= 2) {
        const label = run[0].place!.trim();
        const when = fromISODate(run[0].happened_on);
        add({ key: `trip-${p}-${run[0].happened_on}`, title: `${label}, ${MONTHS[when.getMonth()]} ${when.getFullYear()}`, kind: 'trip', reason: `Moments at ${label} within two weeks`, ids: run.map((m) => m.id) });
      }
      run = [];
    };
    for (const m of list) {
      if (run.length && days(m.happened_on, run[run.length - 1].happened_on) > 14) flush();
      run.push(m);
    }
    flush();
  }
  const tripWords = sorted.filter((m) => /\b(trip|vacation|holiday at|beach|camping|road trip)\b/.test(words(m)));
  if (tripWords.length >= 2) add({ key: 'trips-words', title: 'Trips and adventures', kind: 'trip', reason: 'Moments that mention a trip, beach or camping', ids: tripWords.map((m) => m.id) });

  // Busy days: three or more moments on the same day.
  const byDay = new Map<string, string[]>();
  for (const m of sorted) byDay.set(m.happened_on, [...(byDay.get(m.happened_on) ?? []), m.id]);
  for (const [day, ids] of byDay) {
    if (ids.length < 3) continue;
    const d = fromISODate(day);
    add({ key: `day-${day}`, title: `A big day: ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`, kind: 'event', reason: `${ids.length} moments on the same day`, ids });
  }

  // Firsts collection.
  const firsts = sorted.filter((m) => m.category === 'Firsts');
  if (firsts.length >= 3) add({ key: 'firsts', title: `${childName}’s firsts`, kind: 'firsts', reason: 'Every moment marked Firsts', ids: firsts.map((m) => m.id) });

  // Month collections: months with four or more moments, newest first.
  const byMonth = new Map<string, string[]>();
  for (const m of sorted) byMonth.set(m.happened_on.slice(0, 7), [...(byMonth.get(m.happened_on.slice(0, 7)) ?? []), m.id]);
  for (const [ym, ids] of [...byMonth.entries()].reverse()) {
    if (ids.length < 4) continue;
    const [y, mo] = ym.split('-').map(Number);
    add({ key: `month-${ym}`, title: `${MONTHS[mo - 1]} ${y}`, kind: 'month', reason: `${ids.length} moments that month`, ids });
  }

  return out;
}
