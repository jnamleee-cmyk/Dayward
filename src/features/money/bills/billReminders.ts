import type { Reminder } from '@/services/notifications';
import { addDays, formatDate, toDate, toLocalDate } from '@/shared/utils/dates';
import { formatCents } from '@/shared/utils/money';

import type { Bill } from './bills';
import { occurrencesBetween } from './recurrence';

export const BILL_REMINDER_PREFIX = 'bill:';

// iOS keeps at most 64 pending notifications per app.
const MAX_REMINDERS = 50;
const REMINDER_HOUR = 9;

function describeLeadTime(days: number): string {
  if (days === 0) return 'today';
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}

function describeAmount({ amountCents, amountVaries }: Bill, due: string): string {
  const amount = formatCents(amountCents);
  if (!amountVaries) return `${amount} on ${formatDate(due)}`;
  return `Due ${formatDate(due)}. Last amount ${amount}, update it if it changed.`;
}

/** The soonest reminders over the next year, so they keep arriving if the app is not opened. */
export function planBillReminders(bills: Bill[], now: Date): Reminder[] {
  const today = toLocalDate(now);
  return bills
    .filter((bill) => bill.status === 'active')
    .flatMap((bill) =>
      occurrencesBetween(bill, today, addDays(today, 365)).map((due) => ({
        id: `${BILL_REMINDER_PREFIX}${bill.id}:${due}`,
        title: `${bill.name} is due ${describeLeadTime(bill.remindDaysBefore)}`,
        body: describeAmount(bill, due),
        date: toDate(addDays(due, -bill.remindDaysBefore), REMINDER_HOUR),
      })),
    )
    .filter((reminder) => reminder.date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_REMINDERS);
}
