import type { AppDatabase } from '@/database/client';
import { migrateDatabase } from '@/database/migrate';
import type { BillInput } from '@/features/money/bills/billRepository';
import { cardsQuery, createCard } from '@/features/money/cards/cardRepository';
import { toPayPeriods } from '@/features/money/paychecks/payPeriods';
import { payPeriodsQuery } from '@/features/money/paychecks/payRepository';
import { paySetting, type PaySettings } from '@/features/money/paychecks/paySchedule';
import { moneyInQuery, spendingQuery } from '@/features/money/spending/spendingRepository';

import { openTestDatabase } from './database';

// Import this file before anything that uses the database.
jest.mock('@/database/client', () => ({}));
jest.mock('expo-crypto', () => ({ randomUUID: () => jest.requireActual('crypto').randomUUID() }));

export const paySettings: PaySettings = {
  schedule: { frequency: 'biweekly', anchorDate: '2027-01-08' },
  paycheckCents: 200000,
  savingsGoalCents: 40000,
};

export const rent: BillInput = {
  name: 'Rent',
  description: null,
  category: null,
  cardId: null,
  amountCents: 120000,
  frequency: 'month',
  interval: 1,
  nextDue: '2027-01-31',
  remindDaysBefore: 2,
  amountVaries: false,
};

/** Points the repositories at an empty database, with the clock stopped at noon. */
export async function openMoneyApp(startDate = '2027-01-10'): Promise<AppDatabase> {
  jest.useFakeTimers();
  setToday(startDate);
  const { db } = openTestDatabase();
  await migrateDatabase(db);
  jest.requireMock('@/database/client').db = db;
  return db;
}

export function setToday(date: string, time = '12:00:00'): void {
  jest.setSystemTime(new Date(`${date}T${time}`));
}

export function periods() {
  const { db } = jest.requireMock<{ db: AppDatabase }>('@/database/client');
  const settings = paySetting.read(db);
  if (!settings) return [];
  return toPayPeriods(
    payPeriodsQuery().all(),
    spendingQuery().sync(),
    moneyInQuery().all(),
    settings.schedule,
  );
}

export function currentPeriod() {
  const [period] = periods();
  if (!period) throw new Error('No pay period');
  return period;
}

export function addCard(name: string): string {
  createCard(name);
  const card = cardsQuery()
    .all()
    .find((item) => item.name === name);
  if (!card) throw new Error('Card not saved');
  return card.id;
}
