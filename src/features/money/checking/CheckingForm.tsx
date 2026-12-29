import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { SavingsMove } from '@/database/schema';
import { AppText } from '@/shared/components/AppText';
import { ControlledAmountField } from '@/shared/components/ControlledFields';
import { FormModal } from '@/shared/components/FormModal';
import { tryToSave } from '@/shared/utils/alerts';
import { amountOrZero } from '@/shared/utils/formSchemas';
import { centsToInput } from '@/shared/utils/money';

import type { PayPeriod } from '../paychecks/payPeriods';
import { type Checking, goalsLessMoves } from './checking';
import { setCheckingBalance } from './checkingRepository';

const checkingSchema = z.object({ balance: amountOrZero, plannedSavings: amountOrZero });

type Props = {
  checking?: Checking;
  periods: PayPeriod[];
  moves: SavingsMove[];
  onClose: () => void;
};

export function CheckingForm({ checking, periods, moves, onClose }: Props) {
  const planned = goalsLessMoves(periods, moves);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(checkingSchema),
    defaultValues: {
      balance: '',
      plannedSavings: centsToInput(checking?.plannedSavingsCents ?? Math.max(0, planned)),
    },
  });

  const save = handleSubmit(({ balance, plannedSavings }) => {
    const saved = tryToSave(() =>
      setCheckingBalance({
        balanceCents: balance,
        plannedAdjustmentCents: plannedSavings - planned,
      }),
    );
    if (saved) onClose();
  });

  return (
    <FormModal
      title="Checking balance"
      onCancel={onClose}
      onSave={save}
      saving={formState.isSubmitting}
    >
      <ControlledAmountField
        control={control}
        name="balance"
        label="Balance in your bank app now"
        autoFocus
      />
      <ControlledAmountField
        control={control}
        name="plannedSavings"
        label="Planned savings still in checking"
      />
      <AppText variant="caption" color="textSecondary">
        Debit and cash entries already in the app are treated as part of this balance. Card entries
        are not, until you record paying the card.
      </AppText>
    </FormModal>
  );
}
