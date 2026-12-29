import { relations, sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';

import { recordColumns } from './shared';

export const cards = sqliteTable('cards', {
  ...recordColumns,
  name: text('name').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});

export const billCategories = sqliteTable('bill_categories', {
  ...recordColumns,
  name: text('name').notNull().unique(),
});

export const billFrequencies = ['week', 'month', 'year'] as const;

export const bills = sqliteTable(
  'bills',
  {
    ...recordColumns,
    name: text('name').notNull(),
    description: text('description'),
    categoryId: text('category_id').references(() => billCategories.id),
    cardId: text('card_id').references(() => cards.id),
    frequency: text('frequency', { enum: billFrequencies }).notNull(),
    interval: integer('interval').notNull(),
    anchorDate: text('anchor_date').notNull(),
    remindDaysBefore: integer('remind_days_before').notNull(),
    amountVaries: integer('amount_varies', { mode: 'boolean' }).notNull().default(false),
    endedOn: text('ended_on'),
  },
  (table) => [check('bills_interval_positive', sql`${table.interval} > 0`)],
);

export const billPrices = sqliteTable(
  'bill_prices',
  {
    ...recordColumns,
    billId: text('bill_id')
      .notNull()
      .references(() => bills.id, { onDelete: 'cascade' }),
    amountCents: integer('amount_cents').notNull(),
    effectiveFrom: text('effective_from').notNull(),
  },
  (table) => [unique().on(table.billId, table.effectiveFrom)],
);

export const billPauses = sqliteTable(
  'bill_pauses',
  {
    ...recordColumns,
    billId: text('bill_id')
      .notNull()
      .references(() => bills.id, { onDelete: 'cascade' }),
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
  },
  (table) => [index('bill_pauses_bill_id_idx').on(table.billId)],
);

export const payPeriods = sqliteTable('pay_periods', {
  ...recordColumns,
  startDate: text('start_date').notNull().unique(),
  // The payday it was created for. Moving the start date must not start the next period twice.
  scheduledDate: text('scheduled_date').notNull(),
  paycheckCents: integer('paycheck_cents').notNull(),
  billShareCents: integer('bill_share_cents').notNull(),
  savingsGoalCents: integer('savings_goal_cents').notNull(),
});

/** A payment from checking. Its amount is the total of the records that point to it. */
export const cardPayments = sqliteTable('card_payments', {
  ...recordColumns,
  cardId: text('card_id')
    .notNull()
    .references(() => cards.id),
  date: text('date').notNull(),
});

export const spendingEntries = sqliteTable(
  'spending_entries',
  {
    ...recordColumns,
    date: text('date').notNull(),
    amountCents: integer('amount_cents').notNull(),
    cardId: text('card_id').references(() => cards.id),
    note: text('note'),
    paymentId: text('payment_id').references(() => cardPayments.id),
  },
  (table) => [index('spending_entries_date_idx').on(table.date)],
);

export const spendingExclusions = sqliteTable(
  'spending_exclusions',
  {
    ...recordColumns,
    entryId: text('entry_id')
      .notNull()
      .references(() => spendingEntries.id, { onDelete: 'cascade' }),
    // Deleting a bill keeps the amount, so past spending does not change.
    billId: text('bill_id').references(() => bills.id, { onDelete: 'set null' }),
    amountCents: integer('amount_cents').notNull(),
  },
  (table) => [unique().on(table.entryId, table.billId)],
);

export const moneyInTypes = ['new', 'paid_back', 'from_savings'] as const;

export const moneyIn = sqliteTable(
  'money_in',
  {
    ...recordColumns,
    date: text('date').notNull(),
    amountCents: integer('amount_cents').notNull(),
    type: text('type', { enum: moneyInTypes }).notNull(),
    note: text('note'),
  },
  (table) => [index('money_in_date_idx').on(table.date)],
);

// Saved when a bill comes due, so editing or deleting the bill does not change the balance.
export const billCharges = sqliteTable(
  'bill_charges',
  {
    ...recordColumns,
    billId: text('bill_id').references(() => bills.id, { onDelete: 'set null' }),
    date: text('date').notNull(),
    amountCents: integer('amount_cents').notNull(),
    cardId: text('card_id').references(() => cards.id),
    paymentId: text('payment_id').references(() => cardPayments.id),
  },
  (table) => [unique().on(table.billId, table.date)],
);

export const savingsMoves = sqliteTable('savings_moves', {
  ...recordColumns,
  date: text('date').notNull(),
  amountCents: integer('amount_cents').notNull(),
  note: text('note'),
});

export const billsRelations = relations(bills, ({ one, many }) => ({
  category: one(billCategories, { fields: [bills.categoryId], references: [billCategories.id] }),
  prices: many(billPrices),
  pauses: many(billPauses),
}));

export const billPricesRelations = relations(billPrices, ({ one }) => ({
  bill: one(bills, { fields: [billPrices.billId], references: [bills.id] }),
}));

export const billPausesRelations = relations(billPauses, ({ one }) => ({
  bill: one(bills, { fields: [billPauses.billId], references: [bills.id] }),
}));

export type Card = typeof cards.$inferSelect;
export type BillRow = typeof bills.$inferSelect & {
  category: typeof billCategories.$inferSelect | null;
  prices: (typeof billPrices.$inferSelect)[];
  pauses: (typeof billPauses.$inferSelect)[];
};

export const spendingEntriesRelations = relations(spendingEntries, ({ many }) => ({
  exclusions: many(spendingExclusions),
}));

export const spendingExclusionsRelations = relations(spendingExclusions, ({ one }) => ({
  entry: one(spendingEntries, {
    fields: [spendingExclusions.entryId],
    references: [spendingEntries.id],
  }),
}));

export type SpendingEntry = typeof spendingEntries.$inferSelect & {
  exclusions: (typeof spendingExclusions.$inferSelect)[];
};
export type CardPayment = typeof cardPayments.$inferSelect;
export type MoneyIn = typeof moneyIn.$inferSelect;

export type PayPeriodRow = typeof payPeriods.$inferSelect;

export type BillCharge = typeof billCharges.$inferSelect;
export type SavingsMove = typeof savingsMoves.$inferSelect;
