import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { toLocalDate } from '@/shared/utils/dates';

import { SpendingForm } from '../spending/SpendingForm';
import type { PayPeriod } from '../paychecks/payPeriods';
import { createSpending } from '../spending/spendingRepository';

jest.mock('../spending/spendingRepository', () => ({ createSpending: jest.fn() }));
jest.mock('../cards/cardRepository', () => ({ cardsQuery: jest.fn() }));
jest.mock('drizzle-orm/expo-sqlite', () => ({
  useLiveQuery: () => ({
    data: [{ id: 'visa', name: 'Visa', archived: false }],
  }),
}));
jest.mock('../bills/useBills', () => ({
  useBills: () => ({
    bills: [
      { id: 'rent', name: 'Rent', amountCents: 120000, status: 'active', cardId: null },
      { id: 'gym', name: 'Gym', amountCents: 3000, status: 'active', cardId: 'visa' },
    ],
  }),
}));

const today = toLocalDate(new Date());
const lastEntry = {
  id: 'entry',
  date: today,
  amountCents: 12345,
  cardId: 'visa',
  note: null,
  exclusions: [],
  createdAt: '2027-01-01T00:00:00.000Z',
  updatedAt: '2027-01-01T00:00:00.000Z',
};
const periods = [{ startDate: today, spending: [lastEntry] }] as unknown as PayPeriod[];

beforeEach(() => jest.clearAllMocks());

test('starts with the last source and saves ticked bills', async () => {
  const onClose = jest.fn();
  await render(<SpendingForm periods={periods} onClose={onClose} />);
  expect(screen.getByText(/Last entry: \$123.45/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Amount'), '700');
  await fireEvent.press(screen.getByText('Gym'));
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(createSpending).toHaveBeenCalledWith({
    amountCents: 70000,
    cardId: 'visa',
    date: today,
    note: null,
    exclusions: [{ billId: 'gym', amountCents: 3000 }],
  });
});

test('ticked bills cannot exceed the amount', async () => {
  await render(<SpendingForm periods={periods} onClose={jest.fn()} />);
  await fireEvent.changeText(screen.getByLabelText('Amount'), '20');
  await fireEvent.press(screen.getByText('Gym'));
  await fireEvent.press(screen.getByText('Save'));
  expect(await screen.findByText('The ticked bills add up to more than the amount')).toBeTruthy();
  expect(createSpending).not.toHaveBeenCalled();
});

test('cash spending has no bills to tick', async () => {
  const onClose = jest.fn();
  await render(<SpendingForm periods={periods} onClose={onClose} />);
  await fireEvent.changeText(screen.getByLabelText('Amount'), '50');
  await fireEvent.press(screen.getByText('Gym'));
  await fireEvent.press(screen.getByText('Debit/Cash'));
  expect(screen.queryByText('Gym')).toBeNull();
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(createSpending).toHaveBeenCalledWith(
    expect.objectContaining({ cardId: null, exclusions: [] }),
  );
});
