import { eq } from 'drizzle-orm';
import type { z } from 'zod';

import type { AppDatabase } from './client';
import { appSettings } from './schema';

/** Reads and writes one JSON value in the settings table. */
export function createSetting<Schema extends z.ZodType>(key: string, schema: Schema) {
  type Value = z.infer<Schema>;
  const query = (db: AppDatabase) => db.select().from(appSettings).where(eq(appSettings.key, key));
  const parse = (row?: { value: string }): Value | undefined =>
    row && schema.parse(JSON.parse(row.value));

  return {
    query,
    parse,
    read: (db: AppDatabase) => parse(query(db).get()),
    write(db: AppDatabase, value: Value): void {
      const values = { value: JSON.stringify(value), updatedAt: new Date().toISOString() };
      db.insert(appSettings)
        .values({ key, ...values })
        .onConflictDoUpdate({ target: appSettings.key, set: values })
        .run();
    },
  };
}
