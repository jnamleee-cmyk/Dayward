import { asc, eq, inArray } from 'drizzle-orm';

import { db } from '@/database/client';
import { newRecord, touched } from '@/database/records';
import { billCharges, type Card, cardPayments, cards, spendingEntries } from '@/database/schema';

export const cardsQuery = () => db.select().from(cards).orderBy(asc(cards.name));

export function createCard(name: string): void {
  db.insert(cards)
    .values({ ...newRecord(), name })
    .run();
}

export function updateCard(id: string, values: Partial<Pick<Card, 'name' | 'archived'>>): void {
  db.update(cards)
    .set({ ...values, ...touched() })
    .where(eq(cards.id, id))
    .run();
}

export type CardPaymentInput = {
  cardId: string;
  date: string;
  entryIds: string[];
  chargeIds: string[];
};

export const cardPaymentsQuery = () => db.select().from(cardPayments);

export function createCardPayment({ cardId, date, entryIds, chargeIds }: CardPaymentInput): void {
  db.transaction((tx) => {
    const payment = { ...newRecord(), cardId, date };
    tx.insert(cardPayments).values(payment).run();
    const values = { paymentId: payment.id, ...touched() };
    tx.update(spendingEntries).set(values).where(inArray(spendingEntries.id, entryIds)).run();
    tx.update(billCharges).set(values).where(inArray(billCharges.id, chargeIds)).run();
  });
}

/** Its entries and bills go back to unpaid. */
export function deleteCardPayment(id: string): void {
  db.transaction((tx) => {
    const values = { paymentId: null, ...touched() };
    tx.update(spendingEntries).set(values).where(eq(spendingEntries.paymentId, id)).run();
    tx.update(billCharges).set(values).where(eq(billCharges.paymentId, id)).run();
    tx.delete(cardPayments).where(eq(cardPayments.id, id)).run();
  });
}
