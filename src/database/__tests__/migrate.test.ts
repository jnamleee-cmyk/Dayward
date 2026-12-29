import { sql } from 'drizzle-orm';

import type { AppDatabase } from '../client';
import { migrateDatabase } from '../migrate';
import migrations from '../migrations/migrations';
import { cards } from '../schema';
import { openTestDatabase } from '../../../test-utils/database';

const total = migrations.journal.entries.length;

const appliedTo = (db: AppDatabase) =>
  db.get<{ count: number }>(sql`SELECT count(*) AS count FROM __drizzle_migrations`).count;

function firstMigrations(count: number) {
  return {
    ...migrations,
    journal: { ...migrations.journal, entries: migrations.journal.entries.slice(0, count) },
  };
}

test('creates the database and enables foreign keys', async () => {
  const { db } = openTestDatabase();
  await migrateDatabase(db);
  expect(appliedTo(db)).toBe(total);
  expect(db.get(sql`PRAGMA foreign_keys`)).toEqual({ foreign_keys: 1 });
});

test('upgrading keeps existing records', async () => {
  const { db } = openTestDatabase();
  await migrateDatabase(db, firstMigrations(4));
  db.run(sql`INSERT INTO cards (id, name, archived, created_at, updated_at)
    VALUES ('a', 'Visa', 0, '2027-01-02T10:00:00.000Z', '2027-01-02T10:00:00.000Z')`);

  await migrateDatabase(db);

  expect(appliedTo(db)).toBe(total);
  expect(db.select().from(cards).all()).toEqual([
    expect.objectContaining({ id: 'a', name: 'Visa' }),
  ]);
});

test('running again changes nothing', async () => {
  const { db } = openTestDatabase();
  await migrateDatabase(db);
  await migrateDatabase(db);
  expect(appliedTo(db)).toBe(total);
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

  expect(appliedTo(db)).toBe(1);
  const columns = db.all<{ name: string }>(sql`PRAGMA table_info(test_records)`);
  expect(columns.map((column) => column.name)).not.toContain('extra');
});
