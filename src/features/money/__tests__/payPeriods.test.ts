import {
  addCard,
  currentPeriod,
  openMoneyApp,
  paySettings,
  periods,
  rent,
  setToday,
} from '../../../../test-utils/moneyApp';
import { billsQuery, createBill, deleteBill, pauseBill, updateBill } from '../bills/billRepository';
import { countedCents, startDateLimits, toMonthTotals } from '../paychecks/payPeriods';
import { savePaySettings, syncPayPeriods, updatePayPeriod } from '../paychecks/payRepository';
import {
  createMoneyIn,
  createSpending,
  deleteMoneyIn,
  deleteSpending,
  type SpendingInput,
  updateMoneyIn,
  updateSpending,
} from '../spending/spendingRepository';

const cash: SpendingInput = {
  date: '2027-01-10',
  amountCents: 6000,
  cardId: null,
  note: null,
  exclusions: [],
};

beforeEach(async () => {
  await openMoneyApp();
});

function setUpWorkedExample() {
  const cardId = addCard('Visa');
  createBill(rent);
  const gymId = createBill({ ...rent, name: 'Gym', amountCents: 3000, cardId });
  createBill({ ...rent, name: 'Insurance', amountCents: 60000, frequency: 'year' });
  savePaySettings(paySettings);
  createSpending({
    ...cash,
    amountCents: 70000,
    cardId,
    exclusions: [{ billId: gymId, amountCents: 3000 }],
  });
  createSpending(cash);
  const added = { date: '2027-01-10', note: null };
  createMoneyIn({ ...added, amountCents: 5000, type: 'new' });
  createMoneyIn({ ...added, amountCents: 4000, type: 'paid_back' });
  createMoneyIn({ ...added, amountCents: 10000, type: 'from_savings' });
  return gymId;
}

test('matches the worked example', () => {
  setUpWorkedExample();
  expect(currentPeriod()).toMatchObject({
    startDate: '2027-01-08',
    endDate: '2027-01-21',
    billShareCents: 59077,
    budgetCents: 100923,
    addedCents: 19000,
    spendingCents: 73000,
    leftInBudgetCents: 46923,
    actualSavingsCents: 76923,
  });
});

test('overspending goes negative and lowers the running total', () => {
  savePaySettings(paySettings);
  createSpending({ ...cash, amountCents: 230000 });
  expect(currentPeriod()).toMatchObject({ leftInBudgetCents: -70000, actualSavingsCents: -30000 });

  setToday('2027-01-22');
  syncPayPeriods();
  createSpending({ ...cash, date: '2027-01-22', amountCents: 50000 });
  expect(periods().map((period) => period.runningTotalCents)).toEqual([120000, -30000]);
});

test('fills in missed periods once, using the default paycheck and goal', () => {
  syncPayPeriods();
  expect(periods()).toEqual([]);

  savePaySettings(paySettings);
  setToday('2027-02-20');
  syncPayPeriods();
  syncPayPeriods();
  expect(periods().map(({ startDate, paycheckCents }) => [startDate, paycheckCents])).toEqual([
    ['2027-02-19', 200000],
    ['2027-02-05', 200000],
    ['2027-01-22', 200000],
    ['2027-01-08', 200000],
  ]);
});

test('bill changes update the current bill share and leave past ones alone', () => {
  const id = createBill(rent);
  savePaySettings(paySettings);
  setToday('2027-01-25');
  syncPayPeriods();
  updateBill(id, { ...rent, amountCents: 130000 });
  syncPayPeriods();
  expect(periods().map((period) => period.billShareCents)).toEqual([60000, 55385]);

  pauseBill(id);
  syncPayPeriods();
  expect(periods().map((period) => period.billShareCents)).toEqual([0, 55385]);
});

test('moving a start date for an early payday does not start another period', () => {
  savePaySettings(paySettings);
  setToday('2027-01-22');
  syncPayPeriods();
  createSpending({ ...cash, date: '2027-01-21' });
  expect(currentPeriod().spendingCents).toBe(0);

  const { id, paycheckCents, savingsGoalCents } = currentPeriod();
  updatePayPeriod(id, { startDate: '2027-01-20', paycheckCents, savingsGoalCents });
  syncPayPeriods();
  expect(periods().map(({ startDate, endDate }) => [startDate, endDate])).toEqual([
    ['2027-01-20', '2027-02-04'],
    ['2027-01-08', '2027-01-19'],
  ]);
  expect(currentPeriod().spendingCents).toBe(6000);
});

test('start dates cannot overlap another period or drop records', () => {
  savePaySettings(paySettings);
  createSpending(cash);
  setToday('2027-01-25');
  syncPayPeriods();
  const all = periods();
  expect(all.map((period) => startDateLimits(period, all, '2027-01-25'))).toEqual([
    { min: '2027-01-09', max: '2027-01-25' },
    { max: '2027-01-10' },
  ]);
});

test('changing the schedule keeps existing periods', () => {
  savePaySettings(paySettings);
  savePaySettings({
    ...paySettings,
    schedule: { frequency: 'monthly', days: [31], daysEarly: 0 },
  });
  expect(periods()).toHaveLength(1);
  setToday('2027-01-31');
  syncPayPeriods();
  expect(periods()[0]).toMatchObject({ startDate: '2027-01-29', endDate: '2027-02-25' });
});

test('correcting a payday by a day does not start another period', async () => {
  await openMoneyApp('2027-04-24');
  const twiceMonthly = { frequency: 'semimonthly' as const, daysEarly: 0 };
  savePaySettings({ ...paySettings, schedule: { ...twiceMonthly, days: [14, 30] } });
  const corrected = { ...twiceMonthly, days: [15, 30] };
  savePaySettings({ ...paySettings, schedule: corrected });
  expect(periods()).toHaveLength(1);

  savePaySettings({ ...paySettings, schedule: { ...corrected, daysEarly: 1 } });
  setToday('2027-04-29');
  syncPayPeriods();
  expect(periods().map((period) => period.startDate)).toEqual(['2027-04-29', '2027-04-14']);
});

test('entries can be edited and deleted', () => {
  const gymId = setUpWorkedExample();
  const [card] = currentPeriod().spending.filter((entry) => entry.cardId);
  if (!card) throw new Error('missing');
  const { cardId, date } = card;
  const change = { cardId, date, note: 'Groceries', amountCents: 80000 };
  updateSpending(card.id, { ...change, exclusions: [{ billId: gymId, amountCents: 3000 }] });
  expect(currentPeriod().spendingCents).toBe(83000);
  updateSpending(card.id, { ...change, exclusions: [] });
  expect(currentPeriod().spendingCents).toBe(86000);
  deleteSpending(card.id);
  expect(currentPeriod().spendingCents).toBe(6000);

  const item = currentPeriod().moneyIn.find(({ type }) => type === 'from_savings');
  if (!item) throw new Error('missing');
  updateMoneyIn(item.id, { date, note: null, type: 'new', amountCents: 20000 });
  expect(currentPeriod().addedCents).toBe(29000);
  deleteMoneyIn(item.id);
  expect(currentPeriod().addedCents).toBe(9000);
});

test('deleting a ticked bill does not change past spending', () => {
  const gymId = setUpWorkedExample();
  const entry = () => currentPeriod().spending.find((item) => item.cardId);
  const before = entry()?.updatedAt ?? '';
  setToday('2027-01-11');
  deleteBill(gymId);
  expect(entry()?.exclusions).toEqual([
    expect.objectContaining({ billId: null, amountCents: 3000 }),
  ]);
  expect(entry() && countedCents(entry()!)).toBe(67000);
  // Live queries on spending need the entry itself to change.
  expect((entry()?.updatedAt ?? '') > before).toBe(true);
});

test('monthly view groups by calendar month and leaves out bills added later', () => {
  createBill(rent);
  savePaySettings(paySettings);
  createSpending(cash);
  setToday('2027-02-10');
  syncPayPeriods();
  createSpending({ ...cash, date: '2027-01-31', amountCents: 1000 });
  createSpending({ ...cash, date: '2027-02-01', amountCents: 2000 });
  createBill({ ...rent, name: 'Gym', amountCents: 3000, nextDue: '2027-02-15' });
  expect(toMonthTotals(periods(), billsQuery().sync(), '2027-02-10')).toEqual([
    { month: '2027-02-01', spendingCents: 2000, addedCents: 0, recurringCents: 123000 },
    { month: '2027-01-01', spendingCents: 7000, addedCents: 0, recurringCents: 120000 },
  ]);
});
