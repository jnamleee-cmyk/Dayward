import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { AppText } from '@/shared/components/AppText';
import {
  ControlledAmountField,
  ControlledChoiceField,
  ControlledDateField,
  ControlledTextField,
} from '@/shared/components/ControlledFields';
import { FormModal } from '@/shared/components/FormModal';
import { tryToSave } from '@/shared/utils/alerts';
import { toLocalDate } from '@/shared/utils/dates';
import { amountOrZero, positiveAmount, wholeNumber } from '@/shared/utils/formSchemas';
import { centsToInput } from '@/shared/utils/money';

import { savePaySettings } from './payRepository';
import { payFrequencies, type PaySchedule, type PaySettings } from './paySchedule';

export const paySettingsFormSchema = z
  .object({
    frequency: z.enum(payFrequencies),
    anchorDate: z.string(),
    firstDay: wholeNumber(1, 31),
    secondDay: wholeNumber(1, 31),
    daysEarly: wholeNumber(0, 5),
    paycheck: positiveAmount,
    savingsGoal: amountOrZero,
  })
  .refine((value) => value.frequency !== 'semimonthly' || value.firstDay !== value.secondDay, {
    path: ['secondDay'],
    message: 'Choose two different days',
  })
  .transform(({ frequency, anchorDate, firstDay, secondDay, daysEarly, paycheck, savingsGoal }) => {
    const schedule: PaySchedule =
      frequency === 'weekly' || frequency === 'biweekly'
        ? { frequency, anchorDate }
        : {
            frequency,
            days: frequency === 'monthly' ? [firstDay] : [firstDay, secondDay],
            daysEarly,
          };
    return { schedule, paycheckCents: paycheck, savingsGoalCents: savingsGoal };
  });

type Props = { settings?: PaySettings; onClose: () => void };

const frequencies = [
  { value: 'weekly' as const, label: 'Weekly' },
  { value: 'biweekly' as const, label: 'Every 2 weeks' },
  { value: 'semimonthly' as const, label: 'Twice a month' },
  { value: 'monthly' as const, label: 'Monthly' },
];

export function PaySettingsForm({ settings, onClose }: Props) {
  const schedule = settings?.schedule;
  const [firstDay = 1, secondDay = 15] = schedule && 'days' in schedule ? schedule.days : [];
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(paySettingsFormSchema),
    defaultValues: {
      frequency: schedule?.frequency ?? 'biweekly',
      anchorDate:
        schedule && 'anchorDate' in schedule ? schedule.anchorDate : toLocalDate(new Date()),
      firstDay: String(firstDay),
      secondDay: String(secondDay),
      daysEarly: String(schedule && 'days' in schedule ? schedule.daysEarly : 0),
      paycheck: settings ? centsToInput(settings.paycheckCents) : '',
      savingsGoal: settings ? centsToInput(settings.savingsGoalCents) : '',
    },
  });
  const frequency = useWatch({ control, name: 'frequency' });
  const byWeek = frequency === 'weekly' || frequency === 'biweekly';

  const save = handleSubmit((input) => {
    if (tryToSave(() => savePaySettings(input))) onClose();
  });

  return (
    <FormModal
      title="Pay schedule"
      onCancel={onClose}
      onSave={save}
      saving={formState.isSubmitting}
    >
      <ControlledChoiceField
        control={control}
        name="frequency"
        label="Paid"
        options={frequencies}
      />
      {byWeek ? (
        <ControlledDateField control={control} name="anchorDate" label="A recent payday" />
      ) : (
        <>
          <ControlledTextField
            control={control}
            name="firstDay"
            label={
              frequency === 'monthly'
                ? 'Payday (day of the month)'
                : 'First payday (day of the month)'
            }
            keyboardType="number-pad"
          />
          {frequency === 'semimonthly' ? (
            <ControlledTextField
              control={control}
              name="secondDay"
              label="Second payday (day of the month)"
              keyboardType="number-pad"
            />
          ) : null}
          <AppText variant="caption" color="textSecondary">
            Use 31 for the last day of the month. Weekend paydays move to Friday.
          </AppText>
          <ControlledTextField
            control={control}
            name="daysEarly"
            label="Days early it usually arrives"
            keyboardType="number-pad"
          />
        </>
      )}
      <ControlledAmountField control={control} name="paycheck" label="Usual paycheck" />
      <ControlledAmountField
        control={control}
        name="savingsGoal"
        label="Savings goal per paycheck"
      />
      {settings ? (
        <AppText variant="caption" color="textSecondary">
          The paycheck and goal apply to new paychecks. A new schedule also updates the current bill
          share.
        </AppText>
      ) : null}
    </FormModal>
  );
}
