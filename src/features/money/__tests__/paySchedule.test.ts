import { paydayAfter, paydayOnOrBefore, type PaySchedule } from '../paychecks/paySchedule';

const weekly: PaySchedule = { frequency: 'weekly', anchorDate: '2027-01-08' };
const biweekly: PaySchedule = { frequency: 'biweekly', anchorDate: '2027-01-08' };
const semimonthly: PaySchedule = { frequency: 'semimonthly', days: [15, 31], daysEarly: 0 };
const dayEarly: PaySchedule = { ...semimonthly, daysEarly: 1 };
const monthly: PaySchedule = { frequency: 'monthly', days: [30], daysEarly: 0 };

test.each([
  [weekly, '2027-01-14', '2027-01-08', '2027-01-15'],
  [biweekly, '2027-01-22', '2027-01-22', '2027-02-05'],
  // Before the anchor
  [biweekly, '2027-01-07', '2026-12-25', '2027-01-08'],
  // Across the start of daylight saving time
  [biweekly, '2027-03-18', '2027-03-05', '2027-03-19'],
  [semimonthly, '2027-02-20', '2027-02-15', '2027-02-26'],
  [semimonthly, '2027-02-28', '2027-02-26', '2027-03-15'],
  [semimonthly, '2027-01-10', '2026-12-31', '2027-01-15'],
  // Paydays on a Monday, a Sunday, and a Saturday
  [dayEarly, '2027-02-20', '2027-02-13', '2027-02-25'],
  [dayEarly, '2027-04-29', '2027-04-29', '2027-05-13'],
  // The 1st arrives in the month before
  [{ ...monthly, days: [1], daysEarly: 1 }, '2027-02-28', '2027-02-27', '2027-03-31'],
  [monthly, '2027-02-28', '2027-02-26', '2027-03-30'],
  [monthly, '2027-03-01', '2027-02-26', '2027-03-30'],
])('%j around %s', (schedule, date, before, after) => {
  expect(paydayOnOrBefore(schedule, date)).toBe(before);
  expect(paydayAfter(schedule, date)).toBe(after);
});
