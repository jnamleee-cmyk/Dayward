import { desc, eq } from 'drizzle-orm';

import { type AppDatabase, db } from '@/database/client';
import { newRecord, touched } from '@/database/records';
import { payPeriods } from '@/database/schema';
import { toLocalDate } from '@/shared/utils/dates';

import { billsQuery } from '../bills/billRepository';
import { billShare, toBill } from '../bills/bills';
import { nextPeriodStart } from './payPeriods';
import { paychecksPerYear, paydayOnOrBefore, paySetting, type PaySettings } from './paySchedule';

export const paySettingsQuery = () => paySetting.query(db);
export const payPeriodsQuery = () => db.select().from(payPeriods);

function syncWith(tx: AppDatabase): void {
  const settings = paySetting.read(tx);
  if (!settings) return;
  const { schedule, paycheckCents, savingsGoalCents } = settings;
  const today = toLocalDate(new Date());
  const bills = billsQuery(tx)
    .sync()
    .map((row) => toBill(row, today));
  const billShareCents = billShare(bills, paychecksPerYear[schedule.frequency]);

  let latest = tx.select().from(payPeriods).orderBy(desc(payPeriods.startDate)).limit(1).get();
  let start = latest ? nextPeriodStart(schedule, latest) : paydayOnOrBefore(schedule, today);
  while (start <= today) {
    latest = tx
      .insert(payPeriods)
      .values({
        ...newRecord(),
        startDate: start,
        scheduledDate: start,
        paycheckCents,
        savingsGoalCents,
        billShareCents,
      })
      .returning()
      .get();
    start = nextPeriodStart(schedule, latest);
  }

  if (latest && latest.billShareCents !== billShareCents) {
    tx.update(payPeriods)
      .set({ billShareCents, ...touched() })
      .where(eq(payPeriods.id, latest.id))
      .run();
  }
}

/** Starts any periods that are due and updates the current bill share. */
export function syncPayPeriods(): void {
  db.transaction(syncWith);
}

export function savePaySettings(settings: PaySettings): void {
  db.transaction((tx) => {
    paySetting.write(tx, settings);
    syncWith(tx);
  });
}

type PayPeriodInput = { startDate: string; paycheckCents: number; savingsGoalCents: number };

export function updatePayPeriod(id: string, input: PayPeriodInput): void {
  db.update(payPeriods)
    .set({ ...input, ...touched() })
    .where(eq(payPeriods.id, id))
    .run();
}
