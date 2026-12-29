import type { BillRow } from '@/database/schema';

import { type Frequency, nextOccurrence, occurrencesBetween } from './recurrence';

export type BillStatus = 'active' | 'paused' | 'canceled';

export type Bill = Pick<
  BillRow,
  | 'id'
  | 'name'
  | 'description'
  | 'cardId'
  | 'frequency'
  | 'interval'
  | 'anchorDate'
  | 'remindDaysBefore'
  | 'amountVaries'
> & {
  category: string | null;
  amountCents: number;
  status: BillStatus;
  nextDue: string;
};

export function newestPriceFirst(prices: BillRow['prices']): BillRow['prices'] {
  return [...prices].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
}

function priceOn(prices: BillRow['prices'], date: string): number {
  const sorted = newestPriceFirst(prices);
  const price = sorted.find((item) => item.effectiveFrom <= date) ?? sorted.at(-1);
  if (!price) throw new Error('Bill has no price');
  return price.amountCents;
}

function statusOn({ endedOn, pauses }: BillRow, date: string): BillStatus {
  if (endedOn && endedOn <= date) return 'canceled';
  const paused = pauses.some(
    ({ startDate, endDate }) => startDate <= date && (!endDate || date < endDate),
  );
  return paused ? 'paused' : 'active';
}

/** The bill as it stands on a given day. */
export function toBill(row: BillRow, today: string): Bill {
  return {
    ...row,
    category: row.category?.name ?? null,
    amountCents: priceOn(row.prices, today),
    status: statusOn(row, today),
    nextDue: nextOccurrence(row, today),
  };
}

/** The bill on each date it comes due, leaving out dates when it is paused or canceled. */
export function chargesBetween(row: BillRow, from: string, to: string) {
  return occurrencesBetween(row, from, to)
    .map((date) => ({ date, bill: toBill(row, date) }))
    .filter(({ bill }) => bill.status === 'active')
    .map(({ date, bill }) => ({ date, amountCents: bill.amountCents }));
}

const periodsPerYear: Record<Frequency, number> = { week: 52, month: 12, year: 1 };

// Paused and canceled bills are excluded. Not rounded, so callers round once.
function yearlyCost(bills: Bill[]): number {
  return bills
    .filter((bill) => bill.status === 'active')
    .reduce(
      (sum, bill) => sum + (bill.amountCents * periodsPerYear[bill.frequency]) / bill.interval,
      0,
    );
}

export function recurringTotals(bills: Bill[]): { monthlyCents: number; yearlyCents: number } {
  const yearly = yearlyCost(bills);
  return { monthlyCents: Math.round(yearly / 12), yearlyCents: Math.round(yearly) };
}

/** The part of the yearly bills that each paycheck covers. */
export function billShare(bills: Bill[], paychecksPerYear: number): number {
  return Math.round(yearlyCost(bills) / paychecksPerYear);
}

/** The monthly total as it stood on a past date, leaving out bills added later. */
export function monthlyRecurringOn(rows: BillRow[], date: string): number {
  const known = rows.filter((row) => row.prices.some((price) => price.effectiveFrom <= date));
  return recurringTotals(known.map((row) => toBill(row, date))).monthlyCents;
}
