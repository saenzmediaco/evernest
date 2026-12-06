import { ageLabel } from './dates';

/** "AT 8 MONTHS", "BEFORE MILA WAS BORN", or the date when there's no birthday. */
export function songAge(heardOn: string, birthdate: string | null, name: string, formatted: string): string {
  if (!birthdate) return formatted;
  const age = ageLabel(birthdate, heardOn);
  if (age === 'before birth') return `Before ${name} was born`;
  return `At ${age}`;
}
