import { desc, eq } from 'drizzle-orm';

import type { AppDatabase } from '@/database/client';
import { type TestRecord, testRecords } from '@/database/schema';

export type TestRecordInput = Pick<TestRecord, 'title' | 'amountCents' | 'date' | 'note'>;

type Dependencies = { newId: () => string; now?: () => Date };

export function createTestRecordRepository(
  db: AppDatabase,
  { newId, now = () => new Date() }: Dependencies,
) {
  return {
    // Not executed here, so it can back a live query.
    listQuery: () => db.select().from(testRecords).orderBy(desc(testRecords.createdAt)),

    get: (id: string): TestRecord | undefined =>
      db.select().from(testRecords).where(eq(testRecords.id, id)).get(),

    create(input: TestRecordInput): TestRecord {
      const timestamp = now().toISOString();
      return db
        .insert(testRecords)
        .values({ ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp })
        .returning()
        .get();
    },

    update(id: string, input: TestRecordInput): TestRecord {
      const [record] = db
        .update(testRecords)
        .set({ ...input, updatedAt: now().toISOString() })
        .where(eq(testRecords.id, id))
        .returning()
        .all();
      if (!record) throw new Error('Test record not found');
      return record;
    },

    remove(id: string): void {
      db.delete(testRecords).where(eq(testRecords.id, id)).run();
    },
  };
}
