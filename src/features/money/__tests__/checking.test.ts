import type { AppDatabase } from '@/database/client';
import { toLocalDate } from '@/shared/utils/dates';

import {
  addCard,
  openMoneyApp,
  paySettings,
  periods,
  rent,
  setToday,
} from '../../../../test-utils/moneyApp';
import { billsQuery, createBill, deleteBill, updateBill } from '../bills/billRepository';
import { cardPaymentsQuery, createCardPayment, deleteCardPayment } from '../cards/cardRepository';
import { checkingSetting, goalsLessMoves, toChecking } from '../checking/checking';
import {
  billChargesQuery,
  createSavingsMove,
  savingsMovesQuery,
  setCheckingBalance,
  syncBillCharges,
} from '../checking/checkingRepository';
import { savePaySettings, syncPayPeriods, updatePayPeriod } from '../paychecks/payRepository';
import { createMoneyIn, createSpending, updateSpending } from '../spending/spendingRepository';

const rentDueSoon = { ...rent, nextDue: '2027-01-15' };
const cash = { cardId: null, note: null, exclusions: [] };

let db: AppDatabase;
let rentId: string;

/** Paid Jan 8. On Jan 10, $3,150 in checking with the $400 goal not moved yet. */
beforeEach(async () => {
  db = await openMoneyApp('2027-01-10');
  rentId = createBill(rentDueSoon);
  savePaySettings(paySettings);
  setBalance(315000, 40000);
  setToday('2027-01-10', '13:00:00');
});

function setBalance(balanceCents: number, plannedCents: number) {
  const goals = goalsLessMoves(periods(), savingsMovesQuery().all());
  setCheckingBalance({ balanceCents, plannedAdjustmentCents: plannedCents - goals });
}

function view() {
  syncPayPeriods();
  syncBillCharges();
  const settings = checkingSetting.read(db);
  if (!settings) throw new Error('No balance');
  const records = {
    periods: periods(),
    moves: savingsMovesQuery().all(),
    charges: billChargesQuery().all(),
    payments: cardPaymentsQuery().all(),
    billRows: billsQuery().sync(),
  };
  return toChecking(settings, paySettings.schedule, records, toLocalDate(new Date()));
}

function goTo(date: string) {
  setToday(date);
  view();
}

test('moving planned savings lowers the balance but not what is left', () => {
  const before = periods()[0];
  const start = {
    balanceCents: 315000,
    plannedSavingsCents: 40000,
    unpaidItems: [],
    cardsCents: 0,
    payments: [],
    bills: [{ id: rentId, name: 'Rent', amountCents: 120000 }],
    billsCents: 120000,
    leftToSpendCents: 155000,
  };
  expect(view()).toEqual(start);

  createSavingsMove({ date: '2027-01-10', amountCents: 40000, note: null });
  expect(view()).toEqual({ ...start, balanceCents: 275000, plannedSavingsCents: 0 });
  expect(periods()[0]).toEqual(before);
});

test('subtracts unpaid cards and half of a bill due after the next payday', () => {
  updateBill(rentId, { ...rentDueSoon, nextDue: '2027-01-29' });
  createSpending({ ...cash, cardId: addCard('Visa'), date: '2027-01-10', amountCents: 15000 });
  createSpending({ ...cash, cardId: addCard('Amex'), date: '2027-01-09', amountCents: 5000 });
  // Entered after the card entries, which the bank has not taken out yet
  setBalance(160000, 40000);
  createSavingsMove({ date: '2027-01-11', amountCents: 40000, note: null });
  expect(view()).toMatchObject({
    balanceCents: 120000,
    plannedSavingsCents: 0,
    cardsCents: 20000,
    billsCents: 60000,
    leftToSpendCents: 40000,
  });
});

test('paying a card lowers the balance but not what is left, and can be undone', () => {
  const visa = addCard('Visa');
  createSpending({ ...cash, cardId: visa, date: '2027-01-10', amountCents: 7000 });
  createSpending({ ...cash, cardId: visa, date: '2027-01-10', amountCents: 3000 });
  const before = view();
  expect(before).toMatchObject({ balanceCents: 315000, cardsCents: 10000 });

  const entry = periods()[0]?.spending.find(({ amountCents }) => amountCents === 7000);
  if (!entry) throw new Error('missing');
  const payment = { cardId: visa, date: '2027-01-10', entryIds: [entry.id], chargeIds: [] };
  createCardPayment(payment);
  expect(view()).toMatchObject({
    balanceCents: 308000,
    cardsCents: 3000,
    leftToSpendCents: before.leftToSpendCents,
  });

  deleteCardPayment(cardPaymentsQuery().all()[0]?.id ?? '');
  expect(view()).toEqual(before);
});

test('switching a paid entry to another card makes it unpaid', () => {
  const visa = addCard('Visa');
  const entry = { ...cash, cardId: visa, date: '2027-01-10', amountCents: 7000 };
  createSpending(entry);
  const id = periods()[0]?.spending[0]?.id ?? '';
  createCardPayment({ cardId: visa, date: '2027-01-10', entryIds: [id], chargeIds: [] });
  updateSpending(id, { ...entry, note: 'Dinner' });
  expect(view().cardsCents).toBe(0);
  updateSpending(id, { ...entry, cardId: addCard('Amex') });
  expect(view()).toMatchObject({ balanceCents: 315000, cardsCents: 7000 });
});

test('counts entries added after the balance and ignores earlier ones', () => {
  createSpending({ ...cash, date: '2027-01-09', amountCents: 5000 });
  expect(view().balanceCents).toBe(315000);
  createSpending({ ...cash, date: '2027-01-10', amountCents: 5000 });
  createMoneyIn({ date: '2027-01-10', amountCents: 2000, type: 'from_savings', note: null });
  expect(view().balanceCents).toBe(312000);
});

test('adds paychecks and carries over savings not moved', () => {
  goTo('2027-01-22');
  expect(view()).toMatchObject({
    balanceCents: 315000 - 120000 + 200000,
    // Rent is due again on Feb 15, after one more payday
    billsCents: 60000,
    plannedSavingsCents: 80000,
  });
  createSavingsMove({ date: '2027-01-22', amountCents: 60000, note: null });
  expect(view().plannedSavingsCents).toBe(20000);
});

test('lowering a goal lowers planned savings', () => {
  const [period] = periods();
  if (!period) throw new Error('missing');
  updatePayPeriod(period.id, {
    startDate: period.startDate,
    paycheckCents: period.paycheckCents,
    savingsGoalCents: 25000,
  });
  expect(view().plannedSavingsCents).toBe(25000);
});

test('a bill is paid from what was set aside on its due date, once', () => {
  goTo('2027-01-14');
  expect(view()).toMatchObject({ balanceCents: 315000, billsCents: 120000 });
  goTo('2027-01-15');
  const paid = view();
  expect(paid).toMatchObject({ balanceCents: 195000, billsCents: 0, leftToSpendCents: 155000 });
  expect(view()).toEqual(paid);
});

test('a bill on a card is owed from its due date and counted once', () => {
  const visa = addCard('Visa');
  const gym = {
    ...rentDueSoon,
    name: 'Gym',
    amountCents: 3000,
    cardId: visa,
    nextDue: '2027-01-12',
  };
  const billId = createBill(gym);
  const before = view();
  expect(before).toMatchObject({ billsCents: 123000, cardsCents: 0 });
  goTo('2027-01-13');
  expect(view()).toMatchObject({ balanceCents: 315000, billsCents: 120000, cardsCents: 3000 });
  expect(view().leftToSpendCents).toBe(before.leftToSpendCents);

  // A card total that includes the gym replaces the separate charge.
  const total = { cardId: visa, date: '2027-01-13', amountCents: 70000, note: null };
  createSpending({ ...total, exclusions: [{ billId, amountCents: 3000 }] });
  expect(view().cardsCents).toBe(70000);

  const entryIds = periods().flatMap((period) => period.spending.map(({ id }) => id));
  createCardPayment({ cardId: visa, date: '2027-01-13', entryIds, chargeIds: [] });
  expect(view()).toMatchObject({ balanceCents: 245000, cardsCents: 0 });

  // Paying it from checking later must not add the earlier charge.
  updateBill(billId, { ...gym, cardId: null, nextDue: '2027-02-12' });
  goTo('2027-01-14');
  expect(view().balanceCents).toBe(245000);
});

test('a card bill can be paid without a card total', () => {
  const visa = addCard('Visa');
  createBill({
    ...rentDueSoon,
    name: 'Gym',
    amountCents: 3000,
    cardId: visa,
    nextDue: '2027-01-12',
  });
  goTo('2027-01-13');
  const chargeIds = billChargesQuery()
    .all()
    .map(({ id }) => id);
  createCardPayment({ cardId: visa, date: '2027-01-13', entryIds: [], chargeIds });
  expect(view()).toMatchObject({ balanceCents: 312000, cardsCents: 0 });
});

test.each([
  // Both weeks before the Jan 22 payday
  ['weekly', { frequency: 'week' as const, nextDue: '2027-01-12' }, 2000],
  // 24 of the 26 paydays in the year have passed
  ['yearly', { frequency: 'year' as const, nextDue: '2027-02-15' }, 923],
  ['due on the next payday', { nextDue: '2027-01-22' }, 1000],
])('sets aside a %s bill', (_name, change, expected) => {
  updateBill(rentId, { ...rentDueSoon, amountCents: 1000, ...change });
  expect(view().billsCents).toBe(expected);
});

test('changing or deleting a bill keeps charges already paid', () => {
  goTo('2027-01-16');
  updateBill(rentId, { ...rentDueSoon, nextDue: '2027-02-20', amountCents: 130000 });
  expect(view().balanceCents).toBe(195000);
  deleteBill(rentId);
  expect(view().balanceCents).toBe(195000);
});

test('includes a bill added after its due date', () => {
  goTo('2027-01-13');
  createBill({ ...rentDueSoon, name: 'Gas', amountCents: 4200, nextDue: '2027-01-11' });
  expect(view().balanceCents).toBe(315000 - 4200);
});

test('entering the balance again replaces the estimate', () => {
  goTo('2027-01-15');
  createSpending({ ...cash, date: '2027-01-15', amountCents: 5000 });
  setBalance(188000, 10000);
  expect(view()).toMatchObject({ balanceCents: 188000, plannedSavingsCents: 10000 });
});
