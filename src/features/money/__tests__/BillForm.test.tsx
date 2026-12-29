import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { BillForm } from '../bills/BillForm';
import { createBill } from '../bills/billRepository';

jest.mock('../bills/billRepository', () => ({ createBill: jest.fn() }));
jest.mock('../cards/cardRepository', () => ({ cardsQuery: jest.fn() }));
jest.mock('drizzle-orm/expo-sqlite', () => ({
  useLiveQuery: () => ({
    data: [
      { id: 'visa', name: 'Visa', archived: false },
      { id: 'old', name: 'Old card', archived: true },
    ],
  }),
}));

test('requires a name and a positive amount', async () => {
  await render(<BillForm categories={[]} onClose={jest.fn()} />);
  await fireEvent.changeText(screen.getByLabelText('Amount'), '0');
  await fireEvent.press(screen.getByText('Save'));
  expect(await screen.findByText('Enter a name')).toBeTruthy();
  expect(screen.getByText('Enter an amount like 12.50')).toBeTruthy();
  expect(createBill).not.toHaveBeenCalled();
});

test('saves the chosen values', async () => {
  const onClose = jest.fn();
  await render(<BillForm categories={['Fitness']} onClose={onClose} />);
  expect(screen.queryByText('Old card')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Gym');
  await fireEvent.changeText(screen.getByLabelText('Amount'), '30');
  await fireEvent(screen.getByLabelText('Amount varies'), 'valueChange', true);
  await fireEvent.press(screen.getByText('Years'));
  await fireEvent.press(screen.getByText('Visa'));
  await fireEvent.press(screen.getByText('Fitness'));
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(createBill).toHaveBeenCalledWith(
    expect.objectContaining({
      name: 'Gym',
      amountCents: 3000,
      frequency: 'year',
      interval: 1,
      cardId: 'visa',
      category: 'Fitness',
      description: null,
      remindDaysBefore: 2,
      amountVaries: true,
    }),
  );
});
