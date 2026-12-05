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

/** "3 weeks", "8 months", "1 year 2 months". */
export function ageLabel(birth: string, at: string): string {
  const days = Math.round((fromISODate(at).getTime() - fromISODate(birth).getTime()) / 86400000);
  if (days < 0) return 'before birth';
  if (days < 14) return days === 1 ? '1 day' : `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  const months = monthsBetween(birth, at);
  if (months < 24) return `${months} months`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest ? `${years} years ${rest} mo` : `${years} years`;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 'YYYY-MM' (or 'YYYY-MM-DD') to "October 2026". */
export function monthName(ym: string): string {
  return `${MONTH_NAMES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
}
