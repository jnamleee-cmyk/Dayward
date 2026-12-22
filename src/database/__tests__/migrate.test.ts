import { sql } from 'drizzle-orm';

import { getDatabaseStatus, migrateDatabase } from '../migrate';
import migrations from '../migrations/migrations';
import { testRecords } from '../schema';
import { openTestDatabase } from '../../../test-utils/database';

const total = migrations.journal.entries.length;

function firstMigrations(count: number) {
  return {
    ...migrations,
    journal: { ...migrations.journal, entries: migrations.journal.entries.slice(0, count) },
  };
}

test('creates the database and enables foreign keys', async () => {
  const { db } = openTestDatabase();
  await migrateDatabase(db);
  expect(getDatabaseStatus(db)).toEqual({ migrationsApplied: total, foreignKeysEnabled: true });
  expect(db.select().from(testRecords).all()).toEqual([]);
});

test.each([1, 2])('upgrading from version %i keeps existing records', async (version) => {
  const { db } = openTestDatabase();
  await migrateDatabase(db, firstMigrations(version));
  db.run(sql`INSERT INTO test_records (id, title, amount_cents, date, created_at, updated_at)
    VALUES ('a', 'Before upgrade', 1250, '2027-01-02', '2027-01-02T10:00:00.000Z', '2027-01-02T10:00:00.000Z')`);

  await migrateDatabase(db);

  expect(getDatabaseStatus(db).migrationsApplied).toBe(total);
  expect(db.select().from(testRecords).all()).toEqual([
    expect.objectContaining({ id: 'a', title: 'Before upgrade', amountCents: 1250, note: null }),
  ]);
});

test('running again changes nothing', async () => {
  const { db } = openTestDatabase();
  await migrateDatabase(db);
  await migrateDatabase(db);
  expect(getDatabaseStatus(db).migrationsApplied).toBe(total);
});

test('a failed migration leaves the database as it was', async () => {
  const { db } = openTestDatabase();
  await migrateDatabase(db, firstMigrations(1));
  const broken = {
    ...migrations,
    migrations: {
      ...migrations.migrations,
      m0001: 'ALTER TABLE test_records ADD extra text;--> statement-breakpoint\nNOT SQL;',
    },
  };

  await expect(migrateDatabase(db, broken)).rejects.toThrow();

  expect(getDatabaseStatus(db).migrationsApplied).toBe(1);
  const columns = db.all<{ name: string }>(sql`PRAGMA table_info(test_records)`);
  expect(columns.map((column) => column.name)).not.toContain('extra');
});
