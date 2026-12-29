import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { useToday } from '@/shared/hooks/useToday';
import { queryStatus } from '@/shared/utils/queryStatus';

import { billsQuery } from '../bills/billRepository';
import { cardPaymentsQuery } from '../cards/cardRepository';
import type { PayPeriod } from '../paychecks/payPeriods';
import type { PaySchedule } from '../paychecks/paySchedule';
import { checkingSetting, toChecking } from './checking';
import { billChargesQuery, checkingSettingsQuery, savingsMovesQuery } from './checkingRepository';

/** The checking estimate. Undefined until a balance is entered. */
export function useChecking(periods: PayPeriod[], schedule?: PaySchedule) {
  const today = useToday();
  const savedSettings = useLiveQuery(checkingSettingsQuery());
  const billRows = useLiveQuery(billsQuery());
  const charges = useLiveQuery(billChargesQuery());
  const payments = useLiveQuery(cardPaymentsQuery());
  const moves = useLiveQuery(savingsMovesQuery());

  const settings = checkingSetting.parse(savedSettings.data[0]);
  const records = {
    periods,
    moves: moves.data,
    charges: charges.data,
    payments: payments.data,
    billRows: billRows.data,
  };
  return {
    checking: settings && schedule ? toChecking(settings, schedule, records, today) : undefined,
    moves: moves.data,
    ...queryStatus(savedSettings, billRows, charges, payments, moves),
  };
}
