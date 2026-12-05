import type { Milestone } from './data';
import { fromISODate } from './dates';

export type Flashback = { m: Milestone; label: string; exact: boolean; monthsAgo: number };

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/**
 * Moments from this day (or this week) in earlier months and years.
 * Exact same-day matches come first, then the nearest days within 3 days either side.
 */
export function onThisDay(moments: Milestone[], todayISO: string, limit = 8): Flashback[] {
  const t = fromISODate(todayISO);
  const out: Flashback[] = [];
  for (const m of moments) {
    const d = fromISODate(m.happened_on);
    if (d >= t) continue;
    let months = (t.getFullYear() - d.getFullYear()) * 12 + t.getMonth() - d.getMonth();
    // Compare against the same day number in month (today - months); clamp to month length.
    let anchor = new Date(t.getFullYear(), t.getMonth() - months, 1);
    const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
    anchor = new Date(anchor.getFullYear(), anchor.getMonth(), Math.min(t.getDate(), last));
    let diff = Math.round((d.getTime() - anchor.getTime()) / 86400000);
    // A date late in the previous month can be closer to this month's anchor.
    if (diff > 3 && months > 0) {
      const prev = new Date(t.getFullYear(), t.getMonth() - months + 1, 1);
      const pl = new Date(prev.getFullYear(), prev.getMonth() + 1, 0).getDate();
      const pa = new Date(prev.getFullYear(), prev.getMonth(), Math.min(t.getDate(), pl));
      const pd = Math.round((d.getTime() - pa.getTime()) / 86400000);
      if (Math.abs(pd) <= 3) {
        months -= 1;
        diff = pd;
      }
    }
    if (months < 1 || Math.abs(diff) > 3) continue;
    const exact = diff === 0;
    const span = months % 12 === 0 ? plural(months / 12, 'year') : months < 24 ? plural(months, 'month') : `${plural(Math.floor(months / 12), 'year')} ${plural(months % 12, 'month')}`;
    out.push({ m, exact, monthsAgo: months, label: `${span} ago ${exact ? 'today' : 'this week'}` });
  }
  out.sort((a, b) => Number(b.exact) - Number(a.exact) || a.monthsAgo - b.monthsAgo || b.m.happened_on.localeCompare(a.m.happened_on));
  return out.slice(0, limit);
}
