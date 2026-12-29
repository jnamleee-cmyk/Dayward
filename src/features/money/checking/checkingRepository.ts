import { eq } from 'drizzle-orm';

import { db } from '@/database/client';
import { newRecord, touched } from '@/database/records';
import { billCharges, type SavingsMove, savingsMoves } from '@/database/schema';
import { addDays, laterOf, toLocalDate } from '@/shared/utils/dates';

import { billsQuery } from '../bills/billRepository';
import { chargesBetween } from '../bills/bills';
import { checkingSetting, type CheckingSettings } from './checking';

export const checkingSettingsQuery = () => checkingSetting.query(db);
export const billChargesQuery = () => db.select().from(billCharges);

export function setCheckingBalance(
  input: Pick<CheckingSettings, 'balanceCents' | 'plannedAdjustmentCents'>,
): void {
  const now = new Date();
  const date = toLocalDate(now);
  checkingSetting.write(db, {
    ...input,
    date,
    enteredAt: now.toISOString(),
    chargedThrough: date,
  });
}

/** Records bills that have come due since the balance was entered. */
export function syncBillCharges(): void {
  db.transaction((tx) => {
    const settings = checkingSetting.read(tx);
    if (!settings) return;
    const today = toLocalDate(new Date());

    for (const row of billsQuery(tx).sync()) {
      // Only a newly added bill looks further back, so later edits cannot add old charges.
      const isNew = toLocalDate(new Date(row.createdAt)) >= settings.chargedThrough;
      // The entered balance includes bills paid from checking that day, but not card bills.
      const firstDay = row.cardId ? settings.date : addDays(settings.date, 1);
      const from = isNew ? firstDay : laterOf(firstDay, settings.chargedThrough);
      for (const charge of chargesBetween(row, from, today)) {
        tx.insert(billCharges)
          .values({ ...newRecord(), ...charge, billId: row.id, cardId: row.cardId })
          .onConflictDoNothing()
          .run();
      }
    }
    if (settings.chargedThrough !== today) {
      checkingSetting.write(tx, { ...settings, chargedThrough: today });
    }
  });
}

export type SavingsMoveInput = Pick<SavingsMove, 'date' | 'amountCents' | 'note'>;

export const savingsMovesQuery = () => db.select().from(savingsMoves);

export function createSavingsMove(input: SavingsMoveInput): void {
  db.insert(savingsMoves)
    .values({ ...newRecord(), ...input })
    .run();
}

export function updateSavingsMove(id: string, input: SavingsMoveInput): void {
  db.update(savingsMoves)
    .set({ ...input, ...touched() })
    .where(eq(savingsMoves.id, id))
    .run();
}

export function deleteSavingsMove(id: string): void {
  db.delete(savingsMoves).where(eq(savingsMoves.id, id)).run();
}
