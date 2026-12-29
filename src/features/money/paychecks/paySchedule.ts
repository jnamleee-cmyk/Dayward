import { z } from 'zod';

import { createSetting } from '@/database/settings';
import { addDays, addMonths, dateInMonth, dayOfWeek, daysBetween } from '@/shared/utils/dates';

const dayOfMonth = z.number().int().min(1).max(31);

const payScheduleSchema = z.discriminatedUnion('frequency', [
  z.object({ frequency: z.enum(['weekly', 'biweekly']), anchorDate: z.iso.date() }),
  z.object({
    frequency: z.enum(['semimonthly', 'monthly']),
    days: z.array(dayOfMonth).min(1).max(2),
    daysEarly: z.number().int().min(0),
  }),
]);

export type PaySchedule = z.infer<typeof payScheduleSchema>;

const paySettingsSchema = z.object({
  schedule: payScheduleSchema,
  paycheckCents: z.number().int(),
  savingsGoalCents: z.number().int(),
});

/** The pay schedule, and the paycheck and goal that new periods start with. */
export type PaySettings = z.infer<typeof paySettingsSchema>;

export const paySetting = createSetting('pay', paySettingsSchema);

export const payFrequencies = ['weekly', 'biweekly', 'semimonthly', 'monthly'] as const;

export const paychecksPerYear: Record<PaySchedule['frequency'], number> = {
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
};

// Weekend paydays move back to Friday. Early pay that lands on a Sunday arrives on Saturday.
function arrivalDate(payday: string, daysEarly: number): string {
  const weekendDays = { 6: 1, 0: 2 }[dayOfWeek(payday)] ?? 0;
  const arrival = addDays(payday, -weekendDays - daysEarly);
  return dayOfWeek(arrival) === 0 ? addDays(arrival, -1) : arrival;
}

function paydaysAround(schedule: PaySchedule, date: string): string[] {
  if ('anchorDate' in schedule) {
    const length = schedule.frequency === 'weekly' ? 7 : 14;
    const elapsed = Math.floor(daysBetween(schedule.anchorDate, date) / length);
    const latest = addDays(schedule.anchorDate, elapsed * length);
    return [latest, addDays(latest, length)];
  }
  return [-1, 0, 1, 2]
    .flatMap((months) => schedule.days.map((day) => dateInMonth(addMonths(date, months), day)))
    .map((payday) => arrivalDate(payday, schedule.daysEarly))
    .sort();
}

export function paydayOnOrBefore(schedule: PaySchedule, date: string): string {
  const payday = paydaysAround(schedule, date)
    .filter((item) => item <= date)
    .at(-1);
  if (!payday) throw new Error('Pay schedule has no payday');
  return payday;
}

export function paydayAfter(schedule: PaySchedule, date: string): string {
  const payday = paydaysAround(schedule, date).find((item) => item > date);
  if (!payday) throw new Error('Pay schedule has no payday');
  return payday;
}

/** How many paydays fall from one date up to, but not including, another. */
export function countPaydays(schedule: PaySchedule, from: string, before: string): number {
  let count = 0;
  let payday = paydayAfter(schedule, addDays(from, -1));
  while (payday < before) {
    count++;
    payday = paydayAfter(schedule, payday);
  }
  return count;
}
