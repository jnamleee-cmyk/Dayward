import type { AppDatabase } from '@/database/client';
import { billCategories, billPauses, billPrices } from '@/database/schema';
import { toLocalDate } from '@/shared/utils/dates';

import { openMoneyApp, rent, setToday } from '../../../../test-utils/moneyApp';
import {
  billsQuery,
  cancelBill,
  createBill,
  deleteBill,
  pauseBill,
  resumeBill,
  updateBill,
} from '../bills/billRepository';
import { recurringTotals, toBill } from '../bills/bills';

const housing = { ...rent, category: 'Housing' };

let db: AppDatabase;
beforeEach(async () => {
  db = await openMoneyApp();
});

const rows = () => billsQuery().sync();

function bill(id: string, date = toLocalDate(new Date())) {
  const row = rows().find((item) => item.id === id);
  if (!row) throw new Error('Bill not found');
  return toBill(row, date);
}

test('creates a bill with its price and category', () => {
  const id = createBill(housing);
  expect(bill(id)).toMatchObject({
    name: 'Rent',
    category: 'Housing',
    amountCents: 120000,
    status: 'active',
    nextDue: '2027-01-31',
  });
});

test('a price change applies from the day it is made', () => {
  const id = createBill(housing);
  setToday('2027-02-10');
  updateBill(id, { ...housing, nextDue: '2027-02-28', amountCents: 130000 });
  expect(bill(id, '2027-02-09').amountCents).toBe(120000);
  expect(bill(id, '2027-02-10').amountCents).toBe(130000);

  updateBill(id, { ...housing, nextDue: '2027-02-28', amountCents: 125000 });
  expect(bill(id).amountCents).toBe(125000);
  expect(db.select().from(billPrices).all()).toHaveLength(2);
});

test('editing other fields keeps a bill on the 31st', () => {
  const id = createBill(housing);
  setToday('2027-02-10');
  updateBill(id, { ...housing, name: 'Apartment', nextDue: '2027-02-28' });
  expect(bill(id, '2027-03-01').nextDue).toBe('2027-03-31');
});

test('choosing a new due date moves the schedule', () => {
  const id = createBill(housing);
  updateBill(id, { ...housing, nextDue: '2027-01-15' });
  expect(bill(id, '2027-02-01').nextDue).toBe('2027-02-15');
});

test('pauses, resumes, and cancels', () => {
  const id = createBill(housing);
  pauseBill(id);
  pauseBill(id);
  expect(bill(id).status).toBe('paused');
  expect(db.select().from(billPauses).all()).toHaveLength(1);

  setToday('2027-03-05');
  resumeBill(id);
  expect(bill(id).status).toBe('active');
  expect(bill(id, '2027-02-01').status).toBe('paused');

  cancelBill(id);
  expect(bill(id).status).toBe('canceled');
});

test('pausing or repricing touches the bill row that live queries watch', () => {
  const id = createBill(housing);
  const before = rows()[0]?.updatedAt ?? '';
  setToday('2027-01-11');
  pauseBill(id);
  expect((rows()[0]?.updatedAt ?? '') > before).toBe(true);
});

test('reuses categories regardless of case', () => {
  createBill(housing);
  createBill({ ...housing, category: 'housing' });
  expect(db.select().from(billCategories).all()).toHaveLength(1);
});

test('deleting a bill deletes its prices and pauses', () => {
  const id = createBill(housing);
  pauseBill(id);
  deleteBill(id);
  expect(rows()).toEqual([]);
  expect(db.select().from(billPrices).all()).toEqual([]);
  expect(db.select().from(billPauses).all()).toEqual([]);
});

test('a failed save changes nothing', () => {
  expect(() => createBill({ ...housing, cardId: 'missing' })).toThrow();
  expect(rows()).toEqual([]);
  expect(db.select().from(billCategories).all()).toEqual([]);
});

test('totals match the worked example and skip paused and canceled bills', () => {
  createBill(housing);
  createBill({ ...housing, name: 'Gym', amountCents: 3000 });
  createBill({ ...housing, name: 'Insurance', amountCents: 60000, frequency: 'year' });
  pauseBill(createBill({ ...housing, name: 'Paused' }));
  cancelBill(createBill({ ...housing, name: 'Canceled' }));
  const bills = rows().map((row) => toBill(row, '2027-01-10'));
  expect(recurringTotals(bills)).toEqual({ monthlyCents: 128000, yearlyCents: 1536000 });
});
