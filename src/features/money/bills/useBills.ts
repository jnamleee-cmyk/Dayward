import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { useToday } from '@/shared/hooks/useToday';
import { queryStatus } from '@/shared/utils/queryStatus';

import { billsQuery } from './billRepository';
import { toBill } from './bills';

/** Bills as they stand on a date, today by default. */
export function useBills(date?: string) {
  const today = useToday();
  const day = date ?? today;
  const query = useLiveQuery(billsQuery());
  const { data } = query;
  const bills = useMemo(
    () =>
      data
        .map((row) => toBill(row, day))
        .sort((a, b) => a.nextDue.localeCompare(b.nextDue) || a.name.localeCompare(b.name)),
    [data, day],
  );
  return { bills, rows: data, ...queryStatus(query) };
}
