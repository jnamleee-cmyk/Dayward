import { amountOrZero, dateWithin, positiveAmount } from '../formSchemas';

test('dates must fall within the limits', () => {
  const schema = dateWithin({ min: '2027-01-08', max: '2027-01-20' });
  const message = (date: string) => schema.safeParse(date).error?.issues[0]?.message;
  expect(message('2027-01-07')).toBe('Choose Jan 8, 2027 or later');
  expect(message('2027-01-21')).toBe('Choose Jan 20, 2027 or earlier');
  expect(message('2027-01-08')).toBeUndefined();
});

test('zero is allowed only where it makes sense', () => {
  expect(positiveAmount.safeParse('0').success).toBe(false);
  expect(amountOrZero.parse('0')).toBe(0);
  expect(positiveAmount.parse('1')).toBe(100);
});
