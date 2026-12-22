import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Temporary. Used only by the diagnostics screen.
export const testRecords = sqliteTable('test_records', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  amountCents: integer('amount_cents').notNull().default(0),
  date: text('date').notNull(),
  note: text('note'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export type TestRecord = typeof testRecords.$inferSelect;
