import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';

import { CheckingSection } from '../checking/CheckingSection';
import { PayPeriodDetails } from './PayPeriodDetails';
import { PaySettingsForm } from './PaySettingsForm';
import { usePayPeriods } from './usePayPeriods';

export function PaycheckScreen() {
  const router = useRouter();
  const { settings, current, periods, error, isLoading } = usePayPeriods();
  const [editingSchedule, setEditingSchedule] = useState(false);

  return (
    <Screen>
      {error ? (
        <EmptyState icon="exclamationmark.triangle" title="Could not load your paychecks" />
      ) : current ? (
        <>
          <CheckingSection current={current} periods={periods} schedule={settings?.schedule} />
          <PayPeriodDetails period={current} periods={periods} />
        </>
      ) : !isLoading ? (
        <EmptyState
          icon="dollarsign.circle"
          title="Set up your paycheck"
          message="Enter when you are paid, how much, and how much you want to save."
          action={<Button label="Set up" onPress={() => setEditingSchedule(true)} />}
        />
      ) : null}

      <ListSection>
        <ListRow title="Recurring bills" onPress={() => router.push('/money/recurring')} />
        <ListRow title="History" onPress={() => router.push('/money/history')} />
        {settings ? (
          <ListRow title="Pay schedule" onPress={() => setEditingSchedule(true)} />
        ) : null}
        <ListRow title="Manage cards" onPress={() => router.push('/money/cards')} />
      </ListSection>

      {editingSchedule ? (
        <PaySettingsForm settings={settings} onClose={() => setEditingSchedule(false)} />
      ) : null}
    </Screen>
  );
}
