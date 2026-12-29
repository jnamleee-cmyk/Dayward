import { randomUUID } from 'expo-crypto';

/** Values for the columns every record shares. */
export function newRecord() {
  const timestamp = new Date().toISOString();
  return { id: randomUUID(), createdAt: timestamp, updatedAt: timestamp };
}

export const touched = () => ({ updatedAt: new Date().toISOString() });
