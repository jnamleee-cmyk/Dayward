import { planBillReminders } from '../bills/billReminders';
import type { Bill } from '../bills/bills';

const now = new Date(2027, 0, 10, 12);

const bill: Bill = {
  id: 'rent',
  name: 'Rent',
  description: null,
  category: null,
  cardId: null,
  frequency: 'month',
  interval: 1,
  anchorDate: '2027-01-31',
  remindDaysBefore: 2,
  amountVaries: false,
  amountCents: 120000,
  status: 'active',
  nextDue: '2027-01-31',
};

test('reminds at 9:00 AM, the chosen number of days before', () => {
  const [first, second] = planBillReminders([bill], now);
  expect(first).toEqual({
    id: 'bill:rent:2027-01-31',
    title: 'Rent is due in 2 days',
    body: '$1,200.00 on Jan 31, 2027',
    date: new Date(2027, 0, 29, 9),
  });
  expect(second?.date).toEqual(new Date(2027, 1, 26, 9));
});

test('asks to update an amount that varies', () => {
  const gas = { ...bill, name: 'Gas', amountCents: 4200, amountVaries: true };
  expect(planBillReminders([gas], now)[0]).toMatchObject({
    title: 'Gas is due in 2 days',
    body: 'Due Jan 31, 2027. Last amount $42.00, update it if it changed.',
  });
});

test('skips a reminder whose time has passed', () => {
  const [first] = planBillReminders([{ ...bill, anchorDate: '2027-01-12' }], now);
  expect(first?.id).toBe('bill:rent:2027-02-12');
});

test('skips paused and canceled bills', () => {
  expect(
    planBillReminders(
      [
        { ...bill, status: 'paused' },
        { ...bill, status: 'canceled' },
      ],
      now,
    ),
  ).toEqual([]);
});

test('keeps the soonest 50 across all bills', () => {
  const weekly = (id: string) => ({ ...bill, id, frequency: 'week' as const });
  const reminders = planBillReminders([weekly('a'), weekly('b')], now);
  expect(reminders).toHaveLength(50);
  expect(new Set(reminders.map(({ id }) => id.split(':')[1]))).toEqual(new Set(['a', 'b']));
});
