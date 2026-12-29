import { describeRecurrence, nextOccurrence, occurrencesBetween } from '../bills/recurrence';

const monthly = { frequency: 'month', interval: 1, anchorDate: '2027-01-31' } as const;

test('the 31st falls back in short months and then returns', () => {
  expect(occurrencesBetween(monthly, '2027-01-01', '2027-05-31')).toEqual([
    '2027-01-31',
    '2027-02-28',
    '2027-03-31',
    '2027-04-30',
    '2027-05-31',
  ]);
});

test('Feb 29 yearly falls on Feb 28 until the next leap year', () => {
  const rule = { frequency: 'year', interval: 1, anchorDate: '2028-02-29' } as const;
  expect(nextOccurrence(rule, '2028-03-01')).toBe('2029-02-28');
  expect(nextOccurrence(rule, '2032-01-01')).toBe('2032-02-29');
});

test('a bill due today is still next', () => {
  expect(nextOccurrence(monthly, '2027-02-28')).toBe('2027-02-28');
  expect(nextOccurrence(monthly, '2027-03-01')).toBe('2027-03-31');
});

test('dates before the anchor return the anchor', () => {
  expect(nextOccurrence(monthly, '2026-06-01')).toBe('2027-01-31');
});

test('supports intervals, across daylight saving and many years', () => {
  const biweekly = { frequency: 'week', interval: 2, anchorDate: '2027-03-05' } as const;
  expect(nextOccurrence(biweekly, '2027-03-06')).toBe('2027-03-19');
  const quarterly = { frequency: 'month', interval: 3, anchorDate: '2010-11-30' } as const;
  expect(nextOccurrence(quarterly, '2027-01-01')).toBe('2027-02-28');
});

test('describes the schedule', () => {
  expect(describeRecurrence(monthly)).toBe('Monthly');
  expect(describeRecurrence({ frequency: 'week', interval: 2 })).toBe('Every 2 weeks');
});
