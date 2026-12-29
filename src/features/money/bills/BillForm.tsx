import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { billFrequencies } from '@/database/schema';
import { Button } from '@/shared/components/Button';
import { ConfirmButton } from '@/shared/components/ConfirmButton';
import {
  ControlledAmountField,
  ControlledChoiceField,
  ControlledDateField,
  ControlledTextField,
} from '@/shared/components/ControlledFields';
import { FormModal } from '@/shared/components/FormModal';
import { SwitchField } from '@/shared/components/SwitchField';
import { tryToSave } from '@/shared/utils/alerts';
import { isLocalDate, toLocalDate } from '@/shared/utils/dates';
import { optionalText, positiveAmount, wholeNumber } from '@/shared/utils/formSchemas';
import { centsToInput } from '@/shared/utils/money';

import { useCardOptions } from '../cards/useCards';
import {
  cancelBill,
  createBill,
  deleteBill,
  pauseBill,
  resumeBill,
  updateBill,
} from './billRepository';
import type { Bill } from './bills';

type Props = { bill?: Bill; categories: string[]; onClose: () => void };

const DEFAULT_REMIND_DAYS = 2;

const billSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name'),
    amount: positiveAmount,
    frequency: z.enum(billFrequencies),
    interval: wholeNumber(1, 99),
    nextDue: z.string().refine(isLocalDate, 'Choose a date'),
    cardId: z.string().nullable(),
    category: optionalText,
    description: optionalText,
    remindDaysBefore: wholeNumber(0, 30),
    amountVaries: z.boolean(),
  })
  .transform(({ amount, ...rest }) => ({ ...rest, amountCents: amount }));

const frequencies = [
  { value: 'week' as const, label: 'Weeks' },
  { value: 'month' as const, label: 'Months' },
  { value: 'year' as const, label: 'Years' },
];

export function BillForm({ bill, categories, onClose }: Props) {
  const cardOptions = useCardOptions('Checking', bill?.cardId);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(billSchema),
    defaultValues: {
      name: bill?.name ?? '',
      amount: bill ? centsToInput(bill.amountCents) : '',
      frequency: bill?.frequency ?? 'month',
      interval: String(bill?.interval ?? 1),
      nextDue: bill?.nextDue ?? toLocalDate(new Date()),
      cardId: bill?.cardId ?? null,
      category: bill?.category ?? '',
      description: bill?.description ?? '',
      remindDaysBefore: String(bill?.remindDaysBefore ?? DEFAULT_REMIND_DAYS),
      amountVaries: bill?.amountVaries ?? false,
    },
  });

  const run = (write: () => void) => {
    if (tryToSave(write)) onClose();
  };
  const save = handleSubmit((input) =>
    run(() => (bill ? updateBill(bill.id, input) : createBill(input))),
  );

  return (
    <FormModal
      title={bill ? 'Edit bill' : 'New bill'}
      onCancel={onClose}
      onSave={save}
      saving={formState.isSubmitting}
    >
      <ControlledTextField control={control} name="name" label="Name" />
      <ControlledAmountField control={control} name="amount" label="Amount" />
      <Controller
        control={control}
        name="amountVaries"
        render={({ field }) => (
          <SwitchField
            label="Amount varies"
            hint="The reminder asks you to update the amount."
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <ControlledDateField control={control} name="nextDue" label="Next due" />
      <ControlledTextField
        control={control}
        name="interval"
        label="Repeats every"
        keyboardType="number-pad"
      />
      <ControlledChoiceField
        control={control}
        name="frequency"
        label="Period"
        options={frequencies}
      />
      {cardOptions.length > 1 ? (
        <ControlledChoiceField
          control={control}
          name="cardId"
          label="Charged to"
          options={cardOptions}
        />
      ) : null}
      <ControlledTextField control={control} name="category" label="Category (optional)" />
      {categories.length > 0 ? (
        <ControlledChoiceField
          control={control}
          name="category"
          label="Used before"
          options={categories.map((name) => ({ value: name, label: name }))}
        />
      ) : null}
      <ControlledTextField control={control} name="description" label="Description (optional)" />
      <ControlledTextField
        control={control}
        name="remindDaysBefore"
        label="Remind me this many days before"
        keyboardType="number-pad"
      />
      {bill ? <BillActions bill={bill} run={run} /> : null}
    </FormModal>
  );
}

function BillActions({ bill, run }: { bill: Bill; run: (write: () => void) => void }) {
  return (
    <>
      {bill.status === 'active' ? (
        <Button label="Pause bill" variant="plain" onPress={() => run(() => pauseBill(bill.id))} />
      ) : null}
      {bill.status === 'paused' ? (
        <Button
          label="Resume bill"
          variant="plain"
          onPress={() => run(() => resumeBill(bill.id))}
        />
      ) : null}
      {bill.status !== 'canceled' ? (
        <ConfirmButton
          label="Cancel bill"
          title={`Cancel ${bill.name}?`}
          message="It stops counting from today. Its history is kept."
          onConfirm={() => run(() => cancelBill(bill.id))}
        />
      ) : null}
      <ConfirmButton
        label="Delete bill"
        title={`Delete ${bill.name}?`}
        message="Its price history is deleted too. Past charges and spending stay."
        onConfirm={() => run(() => deleteBill(bill.id))}
      />
    </>
  );
}
