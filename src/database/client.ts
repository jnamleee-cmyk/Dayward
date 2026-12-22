import { drizzle } from 'drizzle-orm/expo-sqlite';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

// Covers both expo-sqlite and the test driver.
export type AppDatabase = BaseSQLiteDatabase<'sync', unknown, typeof schema>;

export const db = drizzle(openDatabaseSync('dayward.db', { enableChangeListener: true }), {
  schema,
});
