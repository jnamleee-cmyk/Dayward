import { isLocalDate, toLocalDate } from '../dates';

test('uses the local calendar day at both ends of the day', () => {
  expect(toLocalDate(new Date(2027, 0, 2, 0, 1))).toBe('2027-01-02');
  expect(toLocalDate(new Date(2027, 0, 2, 23, 59))).toBe('2027-01-02');
});

test('accepts only real dates', () => {
  expect(isLocalDate('2028-02-29')).toBe(true);
  for (const value of ['2027-02-29', '2027-13-01', '2027-1-2', '01/02/2027', '']) {
    expect(isLocalDate(value)).toBe(false);
  }
});
