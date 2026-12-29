import { useState } from 'react';

import type { SavingsMove } from '@/database/schema';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow, ListSection } from '@/shared/components/List';
import { confirmDestructive, tryToSave } from '@/shared/utils/alerts';
import { formatDate } from '@/shared/utils/dates';
import { formatCents } from '@/shared/utils/money';

import { CardPaymentForm } from '../cards/CardPaymentForm';
import { deleteCardPayment } from '../cards/cardRepository';
import { useCards } from '../cards/useCards';
import type { PayPeriod } from '../paychecks/payPeriods';
import type { PaySchedule } from '../paychecks/paySchedule';
import { CheckingForm } from './CheckingForm';
import { LeftToSpend } from './LeftToSpend';
import { SavingsMoveForm } from './SavingsMoveForm';
import { useChecking } from './useChecking';

type Props = { current: PayPeriod; periods: PayPeriod[]; schedule?: PaySchedule };
type OpenForm = { type: 'balance' } | { type: 'payment' } | { type: 'move'; move?: SavingsMove };

const byNewest = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date);

export function CheckingSection({ current, periods, schedule }: Props) {
  const { cards } = useCards();
  const { checking, moves, error, isLoading } = useChecking(periods, schedule);
  const [form, setForm] = useState<OpenForm | null>(null);
  const close = () => setForm(null);

  if (isLoading) return null;
  if (error) {
    return <EmptyState icon="exclamationmark.triangle" title="Could not load your balance" />;
  }

  const firstDate = periods.at(-1)?.startDate ?? current.startDate;
  const inPeriod = ({ date }: { date: string }) => date >= current.startDate;
  const recentMoves = moves.filter(inPeriod).sort(byNewest);
  const recentPayments = (checking?.payments ?? []).filter(inPeriod).sort(byNewest);

  return (
    <>
      <LeftToSpend
        amountCents={checking?.leftToSpendCents ?? current.leftInBudgetCents}
        endDate={current.endDate}
      />

      {checking ? (
        <>
          <ListSection title="Checking">
            <ListRow
              title="Balance"
              subtitle="Estimate. Tap to match your bank"
              value={formatCents(checking.balanceCents)}
              onPress={() => setForm({ type: 'balance' })}
            />
            <ListRow
              title="Savings not moved yet"
              value={formatCents(-checking.plannedSavingsCents)}
            />
            <ListRow title="Cards not paid yet" value={formatCents(-checking.cardsCents)} />
            <ListRow
              title="Set aside for bills"
              subtitle={checking.bills
                .map((bill) => `${bill.name} ${formatCents(bill.amountCents)}`)
                .join(' · ')}
              value={formatCents(-checking.billsCents)}
            />
            <ListRow title="Left to spend" value={formatCents(checking.leftToSpendCents)} />
          </ListSection>
          {checking.unpaidItems.length > 0 ? (
            <Button
              label="Pay a card"
              variant="plain"
              onPress={() => setForm({ type: 'payment' })}
            />
          ) : null}
          <Button
            label="Moved to savings"
            variant="plain"
            onPress={() => setForm({ type: 'move' })}
          />
        </>
      ) : (
        <ListSection title="Checking">
          <ListRow
            title="Add your checking balance"
            subtitle="Base what is left to spend on what is in your account"
            onPress={() => setForm({ type: 'balance' })}
          />
        </ListSection>
      )}

      {recentPayments.length > 0 ? (
        <ListSection title="Card payments">
          {recentPayments.map((payment) => (
            <ListRow
              key={payment.id}
              title={cards.find(({ id }) => id === payment.cardId)?.name ?? 'Card'}
              subtitle={formatDate(payment.date)}
              value={formatCents(payment.amountCents)}
              onPress={() =>
                confirmDestructive(
                  'Undo this payment?',
                  'What it covered goes back to not paid yet.',
                  {
                    label: 'Undo payment',
                    onConfirm: () => void tryToSave(() => deleteCardPayment(payment.id)),
                  },
                )
              }
            />
          ))}
        </ListSection>
      ) : null}

      {recentMoves.length > 0 ? (
        <ListSection title="Moved to savings">
          {recentMoves.map((move) => (
            <ListRow
              key={move.id}
              title={formatDate(move.date)}
              subtitle={move.note ?? undefined}
              value={formatCents(move.amountCents)}
              onPress={() => setForm({ type: 'move', move })}
            />
          ))}
        </ListSection>
      ) : null}

      {form?.type === 'balance' ? (
        <CheckingForm checking={checking} periods={periods} moves={moves} onClose={close} />
      ) : null}
      {form?.type === 'payment' && checking ? (
        <CardPaymentForm items={checking.unpaidItems} firstDate={firstDate} onClose={close} />
      ) : null}
      {form?.type === 'move' ? (
        <SavingsMoveForm
          move={form.move}
          plannedCents={checking?.plannedSavingsCents ?? 0}
          firstDate={firstDate}
          onClose={close}
        />
      ) : null}
    </>
  );
}
