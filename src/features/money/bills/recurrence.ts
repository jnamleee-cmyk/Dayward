import type { billFrequencies } from '@/database/schema';
import { addDays, addMonths, daysBetween } from '@/shared/utils/dates';

export type Frequency = (typeof billFrequencies)[number];
export type Recurrence = { frequency: Frequency; interval: number; anchorDate: string };

// Always counted from the anchor, so a bill on the 31st returns to the 31st after February.
function occurrence({ frequency, interval, anchorDate }: Recurrence, index: number): string {
  if (frequency === 'week') return addDays(anchorDate, 7 * interval * index);
  return addMonths(anchorDate, (frequency === 'year' ? 12 : 1) * interval * index);
}

function firstIndexOnOrAfter(rule: Recurrence, date: string): number {
  const longestPeriodDays = { week: 7, month: 31, year: 366 }[rule.frequency] * rule.interval;
  const elapsed = daysBetween(rule.anchorDate, date);
  let index = Math.max(0, Math.floor(elapsed / longestPeriodDays));
  while (occurrence(rule, index) < date) index++;
  return index;
}

export function nextOccurrence(rule: Recurrence, onOrAfter: string): string {
  return occurrence(rule, firstIndexOnOrAfter(rule, onOrAfter));
}

/** The occurrence before the one on or after a date, even if it is before the anchor. */
export function previousOccurrence(rule: Recurrence, date: string): string {
  return occurrence(rule, firstIndexOnOrAfter(rule, date) - 1);
}

export function occurrencesBetween(rule: Recurrence, from: string, to: string): string[] {
  const dates: string[] = [];
  let index = firstIndexOnOrAfter(rule, from);
  for (let date = occurrence(rule, index); date <= to; date = occurrence(rule, ++index)) {
    dates.push(date);
  }
  return dates;
}

export function describeRecurrence({ frequency, interval }: Omit<Recurrence, 'anchorDate'>) {
  if (interval === 1) return { week: 'Weekly', month: 'Monthly', year: 'Yearly' }[frequency];
  return `Every ${interval} ${frequency}s`;
}
