import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow, ListSection } from '@/shared/components/List';
import { useToday } from '@/shared/hooks/useToday';
import { addDays, formatDate } from '@/shared/utils/dates';
import { formatCents } from '@/shared/utils/money';

import { useBills } from './bills/useBills';
import { LeftToSpend } from './checking/LeftToSpend';
import { useChecking } from './checking/useChecking';
import { usePayPeriods } from './paychecks/usePayPeriods';
import { SpendingForm } from './spending/SpendingForm';

const DUE_SOON_DAYS = 7;

/** The money part of the Today tab. */
export function TodayMoney() {
  const router = useRouter();
  const today = useToday();
  const { bills } = useBills();
  const { settings, current, periods, error, isLoading } = usePayPeriods();
  const { checking, isLoading: checkingLoading } = useChecking(periods, settings?.schedule);
  const [adding, setAdding] = useState(false);

  const dueSoon = bills.filter(
    (bill) => bill.status === 'active' && bill.nextDue <= addDays(today, DUE_SOON_DAYS),
  );

  if (isLoading || checkingLoading) return null;
  return (
    <>
      {error ? (
        <EmptyState icon="exclamationmark.triangle" title="Could not load your money" />
      ) : current ? (
        <>
          <LeftToSpend
            amountCents={checking?.leftToSpendCents ?? current.leftInBudgetCents}
            endDate={current.endDate}
          />
          <Button label="Add spending" onPress={() => setAdding(true)} />
          <ListSection title="This paycheck">
            <ListRow
              title="Actual savings so far"
              subtitle={`Goal ${formatCents(current.savingsGoalCents)}`}
              value={formatCents(current.actualSavingsCents)}
              onPress={() => router.navigate('/money')}
            />
          </ListSection>
        </>
      ) : (
        <EmptyState
          icon="dollarsign.circle"
          title="Set up your paycheck"
          message="See what is left to spend and how much you are saving."
          action={<Button label="Get started" onPress={() => router.navigate('/money')} />}
        />
      )}

      {dueSoon.length > 0 ? (
        <ListSection title="Bills due soon">
          {dueSoon.map((bill) => (
            <ListRow
              key={bill.id}
              title={bill.name}
              subtitle={formatDate(bill.nextDue)}
              value={formatCents(bill.amountCents)}
            />
          ))}
        </ListSection>
      ) : null}

      {adding ? <SpendingForm periods={periods} onClose={() => setAdding(false)} /> : null}
    </>
  );
}
