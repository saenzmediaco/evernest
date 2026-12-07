/** Dates are stored as plain 'YYYY-MM-DD' strings so time zones never shift a milestone by a day. */

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function formatDate(s: string): string {
  return fromISODate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Whole months between birth and a date. */
export function monthsBetween(birth: string, at: string): number {
  const b = fromISODate(birth);
  const t = fromISODate(at);
  return (t.getFullYear() - b.getFullYear()) * 12 + t.getMonth() - b.getMonth() - (t.getDate() < b.getDate() ? 1 : 0);
}

/** Age split for big displays: "3" weeks, "08" months, then "1" year, 6 months from the first birthday on. */
export function ageParts(birth: string, at: string): { big: string; unit: string } | null {
  const days = Math.round((fromISODate(at).getTime() - fromISODate(birth).getTime()) / 86400000);
  if (days < 0) return null;
  if (days < 14) return { big: String(days), unit: days === 1 ? 'day' : 'days' };
  const months = monthsBetween(birth, at);
  if (months < 2) return { big: String(Math.floor(days / 7)), unit: Math.floor(days / 7) === 1 ? 'week' : 'weeks' };
  if (months < 12) return { big: String(months).padStart(2, '0'), unit: 'months' };
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const y = years === 1 ? 'year' : 'years';
  return { big: String(years), unit: rest ? `${y}, ${rest} ${rest === 1 ? 'month' : 'months'}` : y };
}

/** "3 weeks", "8 months", "1 year, 6 months". */
export function ageLabel(birth: string, at: string): string {
  const p = ageParts(birth, at);
  if (!p) return 'before birth';
  return `${Number(p.big)} ${p.unit}`;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 'YYYY-MM' (or 'YYYY-MM-DD') to "October 2026". */
export function monthName(ym: string): string {
  return `${MONTH_NAMES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
}

/** "just now", "5m", "3h", "2d", or a short date for anything older than a week. */
export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
