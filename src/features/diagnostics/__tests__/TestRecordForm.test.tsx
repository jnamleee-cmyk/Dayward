import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { TestRecordForm } from '../components/TestRecordForm';

const initialValues = { title: '', amount: '', date: '2027-01-02', note: '' };

test('shows errors and does not save invalid input', async () => {
  const onSave = jest.fn();
  await render(
    <TestRecordForm
      title="New"
      initialValues={initialValues}
      onSave={onSave}
      onClose={jest.fn()}
    />,
  );
  await fireEvent.press(screen.getByText('Save'));
  expect(await screen.findByText('Enter a title')).toBeTruthy();
  expect(screen.getByText('Enter an amount like 12.50')).toBeTruthy();
  expect(onSave).not.toHaveBeenCalled();
});

test('saves parsed values and closes', async () => {
  const onSave = jest.fn();
  const onClose = jest.fn();
  await render(
    <TestRecordForm title="New" initialValues={initialValues} onSave={onSave} onClose={onClose} />,
  );
  await fireEvent.changeText(screen.getByLabelText('Title'), ' Lunch ');
  await fireEvent.changeText(screen.getByLabelText('Amount'), '12.5');
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(onSave).toHaveBeenCalledWith({
    title: 'Lunch',
    amountCents: 1250,
    date: '2027-01-02',
    note: null,
  });
});
