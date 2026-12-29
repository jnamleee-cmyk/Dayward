import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { ControlledAmountField, ControlledDateField } from '@/shared/components/ControlledFields';
import { FormModal } from '@/shared/components/FormModal';
import { tryToSave } from '@/shared/utils/alerts';
import { toLocalDate } from '@/shared/utils/dates';
import {
  amountOrZero,
  type DateLimits,
  dateWithin,
  positiveAmount,
} from '@/shared/utils/formSchemas';
import { centsToInput } from '@/shared/utils/money';

import { type PayPeriod, startDateLimits } from './payPeriods';
import { updatePayPeriod } from './payRepository';

const payPeriodSchema = (limits: DateLimits) =>
  z.object({ startDate: dateWithin(limits), paycheck: positiveAmount, savingsGoal: amountOrZero });

type Props = { period: PayPeriod; periods: PayPeriod[]; onClose: () => void };

export function PayPeriodForm({ period, periods, onClose }: Props) {
  const limits = startDateLimits(period, periods, toLocalDate(new Date()));
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(payPeriodSchema(limits)),
    defaultValues: {
      startDate: period.startDate,
      paycheck: centsToInput(period.paycheckCents),
      savingsGoal: centsToInput(period.savingsGoalCents),
    },
  });

  const save = handleSubmit(({ startDate, paycheck, savingsGoal }) => {
    const input = { startDate, paycheckCents: paycheck, savingsGoalCents: savingsGoal };
    if (tryToSave(() => updatePayPeriod(period.id, input))) onClose();
  });

  return (
    <FormModal
      title="Edit paycheck"
      onCancel={onClose}
      onSave={save}
      saving={formState.isSubmitting}
    >
      <ControlledAmountField control={control} name="paycheck" label="Paycheck" />
      <ControlledAmountField control={control} name="savingsGoal" label="Savings goal" />
      <ControlledDateField control={control} name="startDate" label="Starts on" />
    </FormModal>
  );
}
