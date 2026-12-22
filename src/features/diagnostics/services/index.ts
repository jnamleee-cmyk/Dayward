import { randomUUID } from 'expo-crypto';

import { db } from '@/database/client';
import { getDatabaseStatus } from '@/database/migrate';

import { createTestRecordRepository } from './testRecordRepository';

export const testRecordRepository = createTestRecordRepository(db, { newId: randomUUID });
export const readDatabaseStatus = () => getDatabaseStatus(db);
