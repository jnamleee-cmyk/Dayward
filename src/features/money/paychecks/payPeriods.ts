import type { BillRow, MoneyIn, PayPeriodRow, SpendingEntry } from '@/database/schema';
import { addDays, addMonths, dateInMonth, earlierOf, laterOf } from '@/shared/utils/dates';
import { sumCents } from '@/shared/utils/money';

import { monthlyRecurringOn } from '../bills/bills';
import { paydayAfter, type PaySchedule } from './paySchedule';

export type PayPeriod = PayPeriodRow & {
  endDate: string;
  isCurrent: boolean;
  spending: SpendingEntry[];
  moneyIn: MoneyIn[];
  budgetCents: number;
  addedCents: number;
  spendingCents: number;
  leftInBudgetCents: number;
  actualSavingsCents: number;
  runningTotalCents: number;
};

const newestFirst = <T extends { date: string; createdAt: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

/** What an entry counts as spending: its amount without the ticked bills. */
export function countedCents(entry: SpendingEntry): number {
  return entry.amountCents - sumCents(entry.exclusions);
}

function totalSpending(entries: SpendingEntry[]): number {
  return entries.reduce((sum, entry) => sum + countedCents(entry), 0);
}

// A payday this close is the same one after a schedule correction, not a new paycheck.
const SAME_PAYDAY_DAYS = 3;

export function nextPeriodStart(
  schedule: PaySchedule,
  { startDate, scheduledDate }: Pick<PayPeriodRow, 'startDate' | 'scheduledDate'>,
): string {
  return paydayAfter(schedule, laterOf(startDate, addDays(scheduledDate, SAME_PAYDAY_DAYS)));
}

/** Every period with its records and figures, newest first. */
export function toPayPeriods(
  rows: PayPeriodRow[],
  entries: SpendingEntry[],
  moneyIn: MoneyIn[],
  schedule: PaySchedule,
): PayPeriod[] {
  const sorted = [...rows].sort((a, b) => a.startDate.localeCompare(b.startDate));
  let runningTotalCents = 0;

  const periods = sorted.map((row, index): PayPeriod => {
    const next = sorted[index + 1];
    const endDate = addDays(next?.startDate ?? nextPeriodStart(schedule, row), -1);
    const inPeriod = ({ date }: { date: string }) => row.startDate <= date && date <= endDate;
    const spending = newestFirst(entries.filter(inPeriod));
    const received = newestFirst(moneyIn.filter(inPeriod));

    const budgetCents = row.paycheckCents - row.billShareCents - row.savingsGoalCents;
    const spendingCents = totalSpending(spending);
    const addedCents = sumCents(received);
    const fromSavingsCents = sumCents(received.filter((item) => item.type === 'from_savings'));
    const actualSavingsCents =
      row.paycheckCents - row.billShareCents + addedCents - fromSavingsCents - spendingCents;
    runningTotalCents += actualSavingsCents;

    return {
      ...row,
      endDate,
      isCurrent: !next,
      spending,
      moneyIn: received,
      budgetCents,
      addedCents,
      spendingCents,
      leftInBudgetCents: budgetCents + addedCents - spendingCents,
      actualSavingsCents,
      runningTotalCents,
    };
  });
  return periods.reverse();
}

/** Dates a period may start on without overlapping another or dropping records. */
export function startDateLimits(period: PayPeriod, periods: PayPeriod[], today: string) {
  const index = periods.findIndex(({ id }) => id === period.id);
  const previous = periods[index + 1];
  const max = earlierOf(period.endDate, today);
  if (previous) return { min: addDays(previous.startDate, 1), max };

  const earliest = [...period.spending, ...period.moneyIn].map(({ date }) => date).sort()[0];
  return { max: earliest ? earlierOf(earliest, max) : max };
}

/** Calendar months from the first period to today, newest first. */
export function toMonthTotals(periods: PayPeriod[], billRows: BillRow[], today: string) {
  const firstDate = periods.at(-1)?.startDate;
  if (!firstDate) return [];
  const entries = periods.flatMap((period) => period.spending);
  const moneyIn = periods.flatMap((period) => period.moneyIn);

  const months = [];
  const firstMonth = dateInMonth(firstDate, 1);
  for (let start = dateInMonth(today, 1); start >= firstMonth; start = addMonths(start, -1)) {
    const end = dateInMonth(start, 31);
    const inMonth = ({ date }: { date: string }) => start <= date && date <= end;
    months.push({
      month: start,
      spendingCents: totalSpending(entries.filter(inMonth)),
      addedCents: sumCents(moneyIn.filter(inMonth)),
      recurringCents: monthlyRecurringOn(billRows, earlierOf(end, today)),
    });
  }
  return months;
}
