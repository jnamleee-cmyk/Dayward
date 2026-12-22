import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { testRecordRepository } from '../services';

export function useTestRecords() {
  const { data, error, updatedAt } = useLiveQuery(testRecordRepository.listQuery());
  return { records: data, error, isLoading: !updatedAt && !error };
}
