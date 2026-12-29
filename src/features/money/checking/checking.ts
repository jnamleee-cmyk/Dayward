import { z } from 'zod';

import type { BillCharge, BillRow, CardPayment, SavingsMove } from '@/database/schema';
import { createSetting } from '@/database/settings';
import { addDays } from '@/shared/utils/dates';
import { sumCents } from '@/shared/utils/money';

import { chargesBetween } from '../bills/bills';
import { nextOccurrence, previousOccurrence } from '../bills/recurrence';
import { type UnpaidItem, unpaidOnCards } from '../cards/cardBalances';
import type { PayPeriod } from '../paychecks/payPeriods';
import { countPaydays, type PaySchedule } from '../paychecks/paySchedule';

const checkingSettingsSchema = z.object({
  /** The day and time the balance was entered. */
  date: z.iso.date(),
  enteredAt: z.string(),
  balanceCents: z.number().int(),
  /** Added to the goals less the moves, so the total starts at the amount entered. */
  plannedAdjustmentCents: z.number().int(),
  chargedThrough: z.iso.date(),
});

export type CheckingSettings = z.infer<typeof checkingSettingsSchema>;

export const checkingSetting = createSetting('checking', checkingSettingsSchema);

/** Savings goals not moved yet, before any adjustment. */
export function goalsLessMoves(periods: PayPeriod[], moves: SavingsMove[]): number {
  return periods.reduce((sum, period) => sum + period.savingsGoalCents, 0) - sumCents(moves);
}

export type Checking = {
  balanceCents: number;
  plannedSavingsCents: number;
  unpaidItems: UnpaidItem[];
  payments: (CardPayment & { amountCents: number })[];
  cardsCents: number;
  bills: { id: string; name: string; amountCents: number }[];
  billsCents: number;
  leftToSpendCents: number;
};

type Records = {
  periods: PayPeriod[];
  moves: SavingsMove[];
  charges: BillCharge[];
  payments: CardPayment[];
  billRows: BillRow[];
};

/**
 * Bills due before the next payday in full, plus an even part of the following one for each
 * paycheck received since the bill was last due.
 */
function setAsideCents(
  row: BillRow,
  schedule: PaySchedule,
  today: string,
  nextPayday: string,
): number {
  const dueFirst = sumCents(chargesBetween(row, addDays(today, 1), addDays(nextPayday, -1)));
  const nextDue = nextOccurrence(row, nextPayday);
  const [following] = chargesBetween(row, nextDue, nextDue);
  if (!following) return dueFirst;

  const lastDue = previousOccurrence(row, nextDue);
  const received = countPaydays(schedule, lastDue, nextPayday);
  const needed = countPaydays(schedule, lastDue, nextDue);
  if (needed === 0) return dueFirst;
  return dueFirst + Math.round((following.amountCents * received) / needed);
}

export function toChecking(
  settings: CheckingSettings,
  schedule: PaySchedule,
  { periods, moves, charges, payments, billRows }: Records,
  today: string,
): Checking {
  // The entered balance already includes anything recorded before it.
  const isNew = ({ date, createdAt }: { date: string; createdAt: string }) =>
    date > settings.date || (date === settings.date && createdAt > settings.enteredAt);

  const entries = periods.flatMap((period) => period.spending);
  const paychecks = periods
    .filter(({ startDate, createdAt }) => isNew({ date: startDate, createdAt }))
    .map(({ paycheckCents }) => ({ amountCents: paycheckCents }));
  const paidWith = (id: string) =>
    sumCents([...entries, ...charges].filter(({ paymentId }) => paymentId === id));
  const cardPayments = payments.map((payment) => ({
    ...payment,
    amountCents: paidWith(payment.id),
  }));

  const balanceCents =
    settings.balanceCents +
    sumCents(paychecks) +
    sumCents(periods.flatMap((period) => period.moneyIn).filter(isNew)) -
    sumCents(entries.filter((entry) => !entry.cardId && isNew(entry))) -
    sumCents(charges.filter((charge) => !charge.cardId && charge.date > settings.date)) -
    sumCents(cardPayments.filter(isNew)) -
    sumCents(moves.filter(isNew));

  const plannedSavingsCents = Math.max(
    0,
    goalsLessMoves(periods, moves) + settings.plannedAdjustmentCents,
  );
  const unpaidItems = unpaidOnCards(entries, charges, billRows);
  const cardsCents = sumCents(unpaidItems);

  const nextPayday = addDays(periods[0]?.endDate ?? today, 1);
  const bills = billRows
    .map((row) => ({
      id: row.id,
      name: row.name,
      amountCents: setAsideCents(row, schedule, today, nextPayday),
    }))
    .filter(({ amountCents }) => amountCents > 0);
  const billsCents = sumCents(bills);

  return {
    balanceCents,
    plannedSavingsCents,
    unpaidItems,
    payments: cardPayments,
    cardsCents,
    bills,
    billsCents,
    leftToSpendCents: balanceCents - plannedSavingsCents - cardsCents - billsCents,
  };
}
