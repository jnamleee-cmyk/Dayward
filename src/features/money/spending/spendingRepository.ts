import { eq } from 'drizzle-orm';

import { type AppDatabase, db } from '@/database/client';
import { newRecord, touched } from '@/database/records';
import { type MoneyIn, moneyIn, spendingEntries, spendingExclusions } from '@/database/schema';

/** A recurring bill included in a card total. */
export type Exclusion = { billId: string | null; amountCents: number };

export type SpendingInput = {
  date: string;
  amountCents: number;
  cardId: string | null;
  note: string | null;
  exclusions: Exclusion[];
};

function addExclusions(tx: AppDatabase, entryId: string, exclusions: Exclusion[]) {
  for (const { billId, amountCents } of exclusions) {
    tx.insert(spendingExclusions)
      .values({ ...newRecord(), entryId, billId, amountCents })
      .run();
  }
}

export const spendingQuery = () =>
  db.query.spendingEntries.findMany({ with: { exclusions: true } });

export function createSpending({ exclusions, ...fields }: SpendingInput): void {
  db.transaction((tx) => {
    const entry = { ...newRecord(), ...fields };
    tx.insert(spendingEntries).values(entry).run();
    addExclusions(tx, entry.id, exclusions);
  });
}

export function updateSpending(id: string, { exclusions, ...fields }: SpendingInput): void {
  db.transaction((tx) => {
    const current = tx.select().from(spendingEntries).where(eq(spendingEntries.id, id)).get();
    if (!current) throw new Error('Spending entry not found');
    // A payment covers one card, so it no longer applies after switching.
    const paymentId = current.cardId === fields.cardId ? current.paymentId : null;
    tx.update(spendingEntries)
      .set({ ...fields, paymentId, ...touched() })
      .where(eq(spendingEntries.id, id))
      .run();
    tx.delete(spendingExclusions).where(eq(spendingExclusions.entryId, id)).run();
    addExclusions(tx, id, exclusions);
  });
}

export function deleteSpending(id: string): void {
  db.delete(spendingEntries).where(eq(spendingEntries.id, id)).run();
}

export type MoneyInInput = Pick<MoneyIn, 'date' | 'amountCents' | 'type' | 'note'>;

export const moneyInQuery = () => db.select().from(moneyIn);

export function createMoneyIn(input: MoneyInInput): void {
  db.insert(moneyIn)
    .values({ ...newRecord(), ...input })
    .run();
}

export function updateMoneyIn(id: string, input: MoneyInInput): void {
  db.update(moneyIn)
    .set({ ...input, ...touched() })
    .where(eq(moneyIn.id, id))
    .run();
}

export function deleteMoneyIn(id: string): void {
  db.delete(moneyIn).where(eq(moneyIn.id, id)).run();
}
