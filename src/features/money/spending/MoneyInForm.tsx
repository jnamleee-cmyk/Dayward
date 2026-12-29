import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { type MoneyIn, moneyInTypes } from '@/database/schema';
import { ConfirmButton } from '@/shared/components/ConfirmButton';
import {
  ControlledAmountField,
  ControlledChoiceField,
  ControlledDateField,
  ControlledTextField,
} from '@/shared/components/ControlledFields';
import { FormModal } from '@/shared/components/FormModal';
import { tryToSave } from '@/shared/utils/alerts';
import { toLocalDate } from '@/shared/utils/dates';
import {
  type DateLimits,
  dateWithin,
  optionalText,
  positiveAmount,
} from '@/shared/utils/formSchemas';
import { centsToInput } from '@/shared/utils/money';

import { createMoneyIn, deleteMoneyIn, updateMoneyIn } from './spendingRepository';

export const moneyInLabels: Record<MoneyIn['type'], string> = {
  new: 'New money',
  paid_back: 'Paid back',
  from_savings: 'From savings',
};

const typeOptions = moneyInTypes.map((value) => ({ value, label: moneyInLabels[value] }));

const moneyInSchema = (limits: DateLimits) =>
  z
    .object({
      amount: positiveAmount,
      type: z.enum(moneyInTypes),
      date: dateWithin(limits),
      note: optionalText,
    })
    .transform(({ amount, ...rest }) => ({ ...rest, amountCents: amount }));

type Props = { item?: MoneyIn; firstDate: string; onClose: () => void };

export function MoneyInForm({ item, firstDate, onClose }: Props) {
  const today = toLocalDate(new Date());
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(moneyInSchema({ min: firstDate, max: today })),
    defaultValues: {
      amount: item ? centsToInput(item.amountCents) : '',
      type: item?.type ?? 'new',
      date: item?.date ?? today,
      note: item?.note ?? '',
    },
  });

  const run = (write: () => void) => {
    if (tryToSave(write)) onClose();
  };
  const save = handleSubmit((input) =>
    run(() => (item ? updateMoneyIn(item.id, input) : createMoneyIn(input))),
  );

  return (
    <FormModal
      title={item ? 'Edit money added' : 'Add money'}
      onCancel={onClose}
      onSave={save}
      saving={formState.isSubmitting}
    >
      <ControlledAmountField control={control} name="amount" label="Amount" autoFocus={!item} />
      <ControlledChoiceField control={control} name="type" label="Type" options={typeOptions} />
      <ControlledDateField control={control} name="date" label="Date" />
      <ControlledTextField control={control} name="note" label="Note (optional)" />
      {item ? (
        <ConfirmButton
          label="Delete"
          title="Delete this entry?"
          message="This cannot be undone."
          onConfirm={() => run(() => deleteMoneyIn(item.id))}
        />
      ) : null}
    </FormModal>
  );
}
