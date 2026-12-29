import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { queryStatus } from '@/shared/utils/queryStatus';

import { moneyInQuery, spendingQuery } from '../spending/spendingRepository';
import { payPeriodsQuery, paySettingsQuery } from './payRepository';
import { toPayPeriods } from './payPeriods';
import { paySetting } from './paySchedule';

/** Pay periods, newest first. Settings are undefined until the pay schedule is set up. */
export function usePayPeriods() {
  const savedSettings = useLiveQuery(paySettingsQuery());
  const rows = useLiveQuery(payPeriodsQuery());
  const spending = useLiveQuery(spendingQuery());
  const moneyIn = useLiveQuery(moneyInQuery());

  const settings = useMemo(() => paySetting.parse(savedSettings.data[0]), [savedSettings.data]);
  const periods = useMemo(
    () => (settings ? toPayPeriods(rows.data, spending.data, moneyIn.data, settings.schedule) : []),
    [settings, rows.data, spending.data, moneyIn.data],
  );

  return {
    settings,
    periods,
    current: periods[0],
    ...queryStatus(savedSettings, rows, spending, moneyIn),
  };
}
