import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import * as schema from '@/database/schema';

// expo-sqlite needs a device, so tests use better-sqlite3.
export function openTestDatabase(path = ':memory:') {
  const connection = new Database(path);
  return { db: drizzle(connection, { schema }), close: () => connection.close() };
}
