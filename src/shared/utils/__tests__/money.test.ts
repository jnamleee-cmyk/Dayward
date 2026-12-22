import { centsToInput, formatCents, parseCents } from '../money';

test.each([
  ['12', 1200],
  ['12.5', 1250],
  ['12.', 1200],
  ['.05', 5],
  ['$1,234.56', 123456],
  ['-3.10', -310],
  ['-0', 0],
  // 4.35 * 100 === 434.99999999999994
  ['4.35', 435],
])('parses %s', (text, cents) => {
  expect(parseCents(text)).toBe(cents);
});

test.each(['', '.', '-', 'abc', '1.005', '1,23', '1 2', '99999999999999999'])(
  'rejects "%s"',
  (text) => {
    expect(parseCents(text)).toBeNull();
  },
);

test('formats cents', () => {
  expect(formatCents(123456789)).toBe('$1,234,567.89');
  expect(formatCents(5)).toBe('$0.05');
  expect(formatCents(-100000)).toBe('-$1,000.00');
});

test('form text parses back to the same amount', () => {
  for (const cents of [0, 5, 1250, -310, 123456]) {
    expect(parseCents(centsToInput(cents))).toBe(cents);
  }
});
