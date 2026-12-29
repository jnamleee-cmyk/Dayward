import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ChoiceField } from '@/shared/components/ChoiceField';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';
import { useToday } from '@/shared/hooks/useToday';
import { formatDateRange, formatMonth } from '@/shared/utils/dates';
import { formatCents } from '@/shared/utils/money';

import { useBills } from '../bills/useBills';
import { type PayPeriod, toMonthTotals } from './payPeriods';
import { usePayPeriods } from './usePayPeriods';

const views = [
  { value: 'paychecks' as const, label: 'Paychecks' },
  { value: 'months' as const, label: 'Months' },
];

function compareToGoal({ actualSavingsCents, savingsGoalCents }: PayPeriod): string {
  const difference = actualSavingsCents - savingsGoalCents;
  if (difference === 0) return 'Goal met';
  return `${formatCents(Math.abs(difference))} ${difference > 0 ? 'over' : 'under'} goal`;
}

export function HistoryScreen() {
  const router = useRouter();
  const today = useToday();
  const { rows } = useBills();
  const { periods, current, error, isLoading } = usePayPeriods();
  const [view, setView] = useState<'paychecks' | 'months'>('paychecks');

  if (error || !current) {
    return (
      <Screen>
        {error ? (
          <EmptyState icon="exclamationmark.triangle" title="Could not load your history" />
        ) : !isLoading ? (
          <EmptyState
            icon="clock"
            title="No history yet"
            message="Set up your paycheck to start."
          />
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen>
      <ChoiceField label="Show" options={views} value={view} onChange={setView} />
      {view === 'paychecks' ? (
        <>
          <ListSection>
            <ListRow
              title="Running total"
              subtitle="Savings from every paycheck, including this one so far"
              value={formatCents(current.runningTotalCents)}
            />
          </ListSection>
          <ListSection title="Actual savings">
            {periods.map((period) => (
              <ListRow
                key={period.id}
                title={formatDateRange(period.startDate, period.endDate)}
                subtitle={`Spent ${formatCents(period.spendingCents)} · ${compareToGoal(period)}`}
                value={formatCents(period.actualSavingsCents)}
                onPress={() =>
                  router.push({ pathname: '/money/period/[id]', params: { id: period.id } })
                }
              />
            ))}
          </ListSection>
        </>
      ) : (
        toMonthTotals(periods, rows, today).map((month) => (
          <ListSection key={month.month} title={formatMonth(month.month)}>
            <ListRow title="Spending" value={formatCents(month.spendingCents)} />
            <ListRow title="Recurring bills" value={formatCents(month.recurringCents)} />
            <ListRow title="Money added" value={formatCents(month.addedCents)} />
          </ListSection>
        ))
      )}
    </Screen>
  );
}
