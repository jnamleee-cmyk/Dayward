import { useLocalSearchParams } from 'expo-router';

import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

import { PayPeriodDetails } from './PayPeriodDetails';
import { usePayPeriods } from './usePayPeriods';

export function PayPeriodScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { periods, isLoading } = usePayPeriods();
  const period = periods.find((item) => item.id === id);

  return (
    <Screen>
      {period ? (
        <PayPeriodDetails period={period} periods={periods} />
      ) : !isLoading ? (
        <EmptyState icon="exclamationmark.triangle" title="Could not load this paycheck" />
      ) : null}
    </Screen>
  );
}
