import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import type { SpendingEntry } from '@/database/schema';
import { AppText } from '@/shared/components/AppText';
import { ConfirmButton } from '@/shared/components/ConfirmButton';
import {
  ControlledAmountField,
  ControlledChoiceField,
  ControlledDateField,
  ControlledTextField,
} from '@/shared/components/ControlledFields';
import { FormModal } from '@/shared/components/FormModal';
import { tryToSave } from '@/shared/utils/alerts';
import { formatDate, toLocalDate } from '@/shared/utils/dates';
import {
  type DateLimits,
  dateWithin,
  optionalText,
  positiveAmount,
} from '@/shared/utils/formSchemas';
import { centsToInput, formatCents, sumCents } from '@/shared/utils/money';

import { useCardOptions } from '../cards/useCards';
import type { PayPeriod } from '../paychecks/payPeriods';
import { createSpending, deleteSpending, updateSpending } from './spendingRepository';
import { TickedBills } from './TickedBills';

const spendingSchema = (limits: DateLimits) =>
  z
    .object({
      amount: positiveAmount,
      cardId: z.string().nullable(),
      date: dateWithin(limits),
      note: optionalText,
      exclusions: z.array(z.object({ billId: z.string().nullable(), amountCents: z.number() })),
    })
    // Bills are ticked only on card totals.
    .transform(({ amount, exclusions, ...rest }) => ({
      ...rest,
      amountCents: amount,
      exclusions: rest.cardId ? exclusions : [],
    }))
    .refine(({ amountCents, exclusions }) => sumCents(exclusions) <= amountCents, {
      path: ['exclusions'],
      message: 'The ticked bills add up to more than the amount',
    });

type Props = { entry?: SpendingEntry; periods: PayPeriod[]; onClose: () => void };

export function SpendingForm({ entry, periods, onClose }: Props) {
  const today = toLocalDate(new Date());
  const entries = periods.flatMap((period) => period.spending);
  const [lastAdded] = [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const initialCardId = entry ? entry.cardId : (lastAdded?.cardId ?? null);
  const sources = useCardOptions('Debit/Cash', initialCardId);

  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(spendingSchema({ min: periods.at(-1)?.startDate ?? today, max: today })),
    defaultValues: {
      amount: entry ? centsToInput(entry.amountCents) : '',
      cardId: initialCardId,
      date: entry?.date ?? today,
      note: entry?.note ?? '',
      exclusions: entry?.exclusions ?? [],
    },
  });
  const [cardId, date] = useWatch({ control, name: ['cardId', 'date'] });
  const previous = entries.find((item) => item.cardId === cardId && item.id !== entry?.id);

  const run = (write: () => void) => {
    if (tryToSave(write)) onClose();
  };
  const save = handleSubmit((input) =>
    run(() => (entry ? updateSpending(entry.id, input) : createSpending(input))),
  );

  return (
    <FormModal
      title={entry ? 'Edit spending' : 'Add spending'}
      onCancel={onClose}
      onSave={save}
      saving={formState.isSubmitting}
    >
      <ControlledAmountField control={control} name="amount" label="Amount" autoFocus={!entry} />
      <ControlledChoiceField control={control} name="cardId" label="Paid with" options={sources} />
      {previous ? (
        <AppText variant="caption" color="textSecondary">
          Last entry: {formatCents(previous.amountCents)} on {formatDate(previous.date)}
        </AppText>
      ) : null}
      <ControlledDateField control={control} name="date" label="Date" />
      <ControlledTextField control={control} name="note" label="Note (optional)" />
      {cardId ? (
        <Controller
          control={control}
          name="exclusions"
          render={({ field, fieldState }) => (
            <TickedBills
              cardId={cardId}
              date={date}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
      ) : null}
      {entry ? (
        <ConfirmButton
          label="Delete"
          title="Delete this entry?"
          message="This cannot be undone."
          onConfirm={() => run(() => deleteSpending(entry.id))}
        />
      ) : null}
    </FormModal>
  );
}
