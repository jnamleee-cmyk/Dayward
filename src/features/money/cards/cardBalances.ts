import type { BillCharge, BillRow, SpendingEntry } from '@/database/schema';
import { addDays } from '@/shared/utils/dates';

// A total entered shortly before the bill was due can already include it.
const EARLY_TICK_DAYS = 3;

export type UnpaidItem = {
  id: string;
  type: 'entry' | 'charge';
  cardId: string;
  title: string;
  date: string;
  amountCents: number;
};

function isTicked(charge: BillCharge, entries: SpendingEntry[]): boolean {
  const earliest = addDays(charge.date, -EARLY_TICK_DAYS);
  return entries.some(
    (entry) =>
      entry.date >= earliest &&
      entry.exclusions.some(({ billId }) => billId !== null && billId === charge.billId),
  );
}

/** What is still owed on cards: entries, and bills not already ticked in one of them. */
export function unpaidOnCards(
  entries: SpendingEntry[],
  charges: BillCharge[],
  billRows: BillRow[],
): UnpaidItem[] {
  const billNames = new Map(billRows.map(({ id, name }) => [id, name]));
  const unpaidEntries = entries.flatMap(({ id, cardId, paymentId, note, date, amountCents }) =>
    cardId && !paymentId
      ? [{ id, type: 'entry' as const, cardId, title: note ?? 'Spending', date, amountCents }]
      : [],
  );
  const unpaidCharges = charges
    .filter((charge) => !charge.paymentId && !isTicked(charge, entries))
    .flatMap(({ id, cardId, billId, date, amountCents }) => {
      if (!cardId) return [];
      const title = billNames.get(billId ?? '') ?? 'Deleted bill';
      return [{ id, type: 'charge' as const, cardId, title, date, amountCents }];
    });
  return [...unpaidEntries, ...unpaidCharges];
}
