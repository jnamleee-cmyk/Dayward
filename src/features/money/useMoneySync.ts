import { useEffect } from 'react';

import { replaceReminders } from '@/services/notifications';
import { useAppActive } from '@/shared/hooks/useAppActive';

import { BILL_REMINDER_PREFIX, planBillReminders } from './bills/billReminders';
import { useBills } from './bills/useBills';
import { syncBillCharges } from './checking/checkingRepository';
import { syncPayPeriods } from './paychecks/payRepository';

/** Keeps pay periods, bill charges, and reminders up to date. Mounted once, for the whole app. */
export function useMoneySync(): void {
  const { bills, isLoading, error } = useBills();

  const sync = () => {
    if (isLoading || error) return;
    try {
      syncPayPeriods();
      syncBillCharges();
    } catch (reason) {
      console.error('Could not update money records', reason);
    }
    replaceReminders(BILL_REMINDER_PREFIX, planBillReminders(bills, new Date())).catch(
      (reason: unknown) => console.error('Could not update bill reminders', reason),
    );
  };

  useAppActive(sync);
  useEffect(sync, [bills, isLoading, error]);
}
