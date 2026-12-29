import { paySettingsFormSchema } from '../paychecks/PaySettingsForm';

jest.mock('../paychecks/payRepository', () => ({}));

test('pay settings keep only the fields the schedule uses', () => {
  const form = {
    frequency: 'semimonthly',
    anchorDate: '2027-01-08',
    firstDay: '15',
    secondDay: '31',
    daysEarly: '1',
    paycheck: '2,000',
    savingsGoal: '400',
  };
  expect(paySettingsFormSchema.parse(form)).toEqual({
    schedule: { frequency: 'semimonthly', days: [15, 31], daysEarly: 1 },
    paycheckCents: 200000,
    savingsGoalCents: 40000,
  });
  expect(paySettingsFormSchema.parse({ ...form, frequency: 'weekly' }).schedule).toEqual({
    frequency: 'weekly',
    anchorDate: '2027-01-08',
  });
  const sameDay = paySettingsFormSchema.safeParse({ ...form, secondDay: '15' });
  expect(sameDay.error?.issues[0]?.message).toBe('Choose two different days');
});
