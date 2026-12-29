import { useState } from 'react';
import { Linking } from 'react-native';

import { useNotificationPermission } from '@/services/notifications';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';
import { formatDate } from '@/shared/utils/dates';
import { formatCents } from '@/shared/utils/money';

import { useCards } from '../cards/useCards';
import { BillForm } from './BillForm';
import { type Bill, type BillStatus, recurringTotals } from './bills';
import { describeRecurrence } from './recurrence';
import { useBills } from './useBills';

const sections: { status: BillStatus; title: string }[] = [
  { status: 'active', title: 'Upcoming' },
  { status: 'paused', title: 'Paused' },
  { status: 'canceled', title: 'Canceled' },
];

export function RecurringScreen() {
  const { bills, error, isLoading } = useBills();
  const { cards } = useCards();
  const permission = useNotificationPermission();
  const [editing, setEditing] = useState<{ bill?: Bill } | null>(null);

  const totals = recurringTotals(bills);
  const categories = [...new Set(bills.flatMap((bill) => bill.category ?? []))].sort();

  function describe(bill: Bill): string {
    const card = cards.find(({ id }) => id === bill.cardId)?.name;
    const due = bill.status === 'active' ? formatDate(bill.nextDue) : null;
    return [due, describeRecurrence(bill), card].filter(Boolean).join(' · ');
  }

  return (
    <Screen>
      {bills.length > 0 ? (
        <ListSection title="Recurring total">
          <ListRow title="Monthly" value={formatCents(totals.monthlyCents)} />
          <ListRow title="Yearly" value={formatCents(totals.yearlyCents)} />
        </ListSection>
      ) : null}

      {permission === 'denied' && bills.length > 0 ? (
        <ListSection>
          <ListRow
            title="Bill reminders are off"
            subtitle="Turn on notifications in iOS Settings"
            onPress={() => void Linking.openSettings()}
          />
        </ListSection>
      ) : null}

      <Button label="Add bill" onPress={() => setEditing({})} />

      {error ? (
        <EmptyState icon="exclamationmark.triangle" title="Could not load bills" />
      ) : !isLoading && bills.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="No recurring bills"
          message="Add rent, subscriptions, and other bills that repeat."
        />
      ) : null}

      {sections.map(({ status, title }) => {
        const matching = bills.filter((bill) => bill.status === status);
        if (matching.length === 0) return null;
        return (
          <ListSection key={status} title={title}>
            {matching.map((bill) => (
              <ListRow
                key={bill.id}
                title={bill.name}
                subtitle={describe(bill)}
                value={formatCents(bill.amountCents)}
                onPress={() => setEditing({ bill })}
              />
            ))}
          </ListSection>
        );
      })}

      {editing ? (
        <BillForm bill={editing.bill} categories={categories} onClose={() => setEditing(null)} />
      ) : null}
    </Screen>
  );
}
