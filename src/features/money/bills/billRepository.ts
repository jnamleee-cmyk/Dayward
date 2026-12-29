import { and, eq, inArray, isNull } from 'drizzle-orm';

import { type AppDatabase, db } from '@/database/client';
import { newRecord, touched } from '@/database/records';
import {
  billCategories,
  billPauses,
  billPrices,
  bills,
  spendingEntries,
  spendingExclusions,
} from '@/database/schema';
import { earlierOf, toLocalDate } from '@/shared/utils/dates';

import { newestPriceFirst } from './bills';
import { type Frequency, nextOccurrence } from './recurrence';

export type BillInput = {
  name: string;
  description: string | null;
  category: string | null;
  cardId: string | null;
  amountCents: number;
  frequency: Frequency;
  interval: number;
  nextDue: string;
  remindDaysBefore: number;
  amountVaries: boolean;
};

const today = () => toLocalDate(new Date());
const isOpenPause = (billId: string) =>
  and(eq(billPauses.billId, billId), isNull(billPauses.endDate));

function categoryId(tx: AppDatabase, name: string | null): string | null {
  if (!name) return null;
  const match = tx
    .select()
    .from(billCategories)
    .all()
    .find((category) => category.name.toLowerCase() === name.toLowerCase());
  if (match) return match.id;
  const category = { ...newRecord(), name };
  tx.insert(billCategories).values(category).run();
  return category.id;
}

function setPrice(tx: AppDatabase, billId: string, amountCents: number, effectiveFrom: string) {
  tx.insert(billPrices)
    .values({ ...newRecord(), billId, amountCents, effectiveFrom })
    .onConflictDoUpdate({
      target: [billPrices.billId, billPrices.effectiveFrom],
      set: { amountCents, ...touched() },
    })
    .run();
}

// Live queries watch only their main table, so every change must also touch the bill.
function changeBill(tx: AppDatabase, id: string, values: Partial<typeof bills.$inferInsert> = {}) {
  tx.update(bills)
    .set({ ...values, ...touched() })
    .where(eq(bills.id, id))
    .run();
}

export const billsQuery = (tx: AppDatabase = db) =>
  tx.query.bills.findMany({ with: { category: true, prices: true, pauses: true } });

export function createBill({ category, amountCents, nextDue, ...fields }: BillInput): string {
  return db.transaction((tx) => {
    const record = newRecord();
    tx.insert(bills)
      .values({
        ...record,
        ...fields,
        categoryId: categoryId(tx, category),
        anchorDate: nextDue,
      })
      .run();
    setPrice(tx, record.id, amountCents, earlierOf(nextDue, today()));
    return record.id;
  });
}

export function updateBill(
  id: string,
  { category, amountCents, nextDue, ...fields }: BillInput,
): void {
  db.transaction((tx) => {
    const current = tx.query.bills
      .findFirst({ where: eq(bills.id, id), with: { prices: true } })
      .sync();
    if (!current) throw new Error('Bill not found');

    const [latest] = newestPriceFirst(current.prices);
    if (latest?.amountCents !== amountCents) setPrice(tx, id, amountCents, today());

    // Keep the anchor when the schedule is unchanged, or the 31st would drift to the 28th.
    const scheduleUnchanged =
      current.frequency === fields.frequency &&
      current.interval === fields.interval &&
      nextOccurrence(current, today()) === nextDue;
    changeBill(tx, id, {
      ...fields,
      categoryId: categoryId(tx, category),
      anchorDate: scheduleUnchanged ? current.anchorDate : nextDue,
    });
  });
}

export function pauseBill(id: string): void {
  db.transaction((tx) => {
    if (tx.select().from(billPauses).where(isOpenPause(id)).get()) return;
    tx.insert(billPauses)
      .values({ ...newRecord(), billId: id, startDate: today() })
      .run();
    changeBill(tx, id);
  });
}

export function resumeBill(id: string): void {
  db.transaction((tx) => {
    tx.update(billPauses)
      .set({ endDate: today(), ...touched() })
      .where(isOpenPause(id))
      .run();
    changeBill(tx, id);
  });
}

export function cancelBill(id: string): void {
  changeBill(db, id, { endedOn: today() });
}

export function deleteBill(id: string): void {
  db.transaction((tx) => {
    const entryIds = tx
      .select({ entryId: spendingExclusions.entryId })
      .from(spendingExclusions)
      .where(eq(spendingExclusions.billId, id));
    tx.update(spendingEntries).set(touched()).where(inArray(spendingEntries.id, entryIds)).run();
    tx.delete(bills).where(eq(bills.id, id)).run();
  });
}
