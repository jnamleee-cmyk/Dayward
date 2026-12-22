import { sql } from 'drizzle-orm';
import { migrate, type useMigrations } from 'drizzle-orm/expo-sqlite/migrator';

import type { AppDatabase } from './client';
import migrations from './migrations/migrations';

export type MigrationBundle = Parameters<typeof useMigrations>[1];

// Foreign keys stay off while migrating: SQLite alters some tables by dropping and rebuilding them,
// and the drop would cascade.
export async function migrateDatabase(
  database: AppDatabase,
  bundle: MigrationBundle = migrations,
): Promise<void> {
  database.run(sql`PRAGMA foreign_keys = OFF`);
  await migrate(database as unknown as Parameters<typeof migrate>[0], bundle);
  database.run(sql`PRAGMA foreign_keys = ON`);
}

export function getDatabaseStatus(database: AppDatabase) {
  const migrationRow = database.get<{ count: number }>(
    sql`SELECT count(*) AS count FROM __drizzle_migrations`,
  );
  const foreignKeyRow = database.get<{ foreign_keys: number }>(sql`PRAGMA foreign_keys`);
  return {
    migrationsApplied: migrationRow.count,
    foreignKeysEnabled: foreignKeyRow.foreign_keys === 1,
  };
}
