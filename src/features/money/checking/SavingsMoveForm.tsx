import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { SavingsMove } from '@/database/schema';
import { ConfirmButton } from '@/shared/components/ConfirmButton';
import {
  ControlledAmountField,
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

import { createSavingsMove, deleteSavingsMove, updateSavingsMove } from './checkingRepository';

const savingsMoveSchema = (limits: DateLimits) =>
  z
    .object({ amount: positiveAmount, date: dateWithin(limits), note: optionalText })
    .transform(({ amount, ...rest }) => ({ ...rest, amountCents: amount }));

type Props = {
  move?: SavingsMove;
  plannedCents: number;
  firstDate: string;
  onClose: () => void;
};

export function SavingsMoveForm({ move, plannedCents, firstDate, onClose }: Props) {
  const today = toLocalDate(new Date());
  const amountCents = move?.amountCents ?? plannedCents;
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(savingsMoveSchema({ min: firstDate, max: today })),
    defaultValues: {
      amount: amountCents > 0 ? centsToInput(amountCents) : '',
      date: move?.date ?? today,
      note: move?.note ?? '',
    },
  });

  const run = (write: () => void) => {
    if (tryToSave(write)) onClose();
  };
  const save = handleSubmit((input) =>
    run(() => (move ? updateSavingsMove(move.id, input) : createSavingsMove(input))),
  );

  return (
    <FormModal
      title="Moved to savings"
      onCancel={onClose}
      onSave={save}
      saving={formState.isSubmitting}
    >
      <ControlledAmountField control={control} name="amount" label="Amount" />
      <ControlledDateField control={control} name="date" label="Date" />
      <ControlledTextField control={control} name="note" label="Note (optional)" />
      {move ? (
        <ConfirmButton
          label="Delete"
          title="Delete this entry?"
          message="This cannot be undone."
          onConfirm={() => run(() => deleteSavingsMove(move.id))}
        />
      ) : null}
    </FormModal>
  );
}
