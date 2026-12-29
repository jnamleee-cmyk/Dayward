import { useState } from 'react';

import type { MoneyIn, SpendingEntry } from '@/database/schema';
import { Button } from '@/shared/components/Button';
import { ListRow, ListSection } from '@/shared/components/List';
import { formatDate, formatDateRange } from '@/shared/utils/dates';
import { formatCents } from '@/shared/utils/money';

import { useCards } from '../cards/useCards';
import { MoneyInForm, moneyInLabels } from '../spending/MoneyInForm';
import { SpendingForm } from '../spending/SpendingForm';
import { PayPeriodForm } from './PayPeriodForm';
import { countedCents, type PayPeriod } from './payPeriods';

type Props = { period: PayPeriod; periods: PayPeriod[] };
type OpenForm =
  | { type: 'spending'; entry?: SpendingEntry }
  | { type: 'moneyIn'; item?: MoneyIn }
  | { type: 'period' };

export function PayPeriodDetails({ period, periods }: Props) {
  const { cards } = useCards();
  const [form, setForm] = useState<OpenForm | null>(null);
  const close = () => setForm(null);

  function describeEntry(entry: SpendingEntry): string {
    const counted = countedCents(entry);
    const parts = [
      formatDate(entry.date),
      counted === entry.amountCents ? null : `${formatCents(counted)} without bills`,
      entry.paymentId ? 'Paid' : null,
      entry.note,
    ];
    return parts.filter(Boolean).join(' · ');
  }

  return (
    <>
      {period.isCurrent ? (
        <>
          <Button label="Add spending" onPress={() => setForm({ type: 'spending' })} />
          <Button label="Add money" variant="plain" onPress={() => setForm({ type: 'moneyIn' })} />
        </>
      ) : null}

      <ListSection title="Savings">
        <ListRow
          title={period.isCurrent ? 'Actual savings so far' : 'Actual savings'}
          value={formatCents(period.actualSavingsCents)}
        />
        <ListRow title="Goal" value={formatCents(period.savingsGoalCents)} />
        <ListRow title="Running total" value={formatCents(period.runningTotalCents)} />
      </ListSection>

      <ListSection title={formatDateRange(period.startDate, period.endDate)}>
        <ListRow
          title="Paycheck"
          value={formatCents(period.paycheckCents)}
          onPress={() => setForm({ type: 'period' })}
        />
        <ListRow title="Bill share" value={formatCents(-period.billShareCents)} />
        <ListRow title="Savings goal" value={formatCents(-period.savingsGoalCents)} />
        <ListRow title="Spending budget" value={formatCents(period.budgetCents)} />
        <ListRow title="Money added" value={formatCents(period.addedCents)} />
        <ListRow title="Spending" value={formatCents(-period.spendingCents)} />
        <ListRow title="Left in budget" value={formatCents(period.leftInBudgetCents)} />
      </ListSection>

      {period.spending.length > 0 ? (
        <ListSection title="Spending">
          {period.spending.map((entry) => (
            <ListRow
              key={entry.id}
              title={cards.find(({ id }) => id === entry.cardId)?.name ?? 'Debit/Cash'}
              subtitle={describeEntry(entry)}
              value={formatCents(entry.amountCents)}
              onPress={() => setForm({ type: 'spending', entry })}
            />
          ))}
        </ListSection>
      ) : null}

      {period.moneyIn.length > 0 ? (
        <ListSection title="Money added">
          {period.moneyIn.map((item) => (
            <ListRow
              key={item.id}
              title={moneyInLabels[item.type]}
              subtitle={[formatDate(item.date), item.note].filter(Boolean).join(' · ')}
              value={formatCents(item.amountCents)}
              onPress={() => setForm({ type: 'moneyIn', item })}
            />
          ))}
        </ListSection>
      ) : null}

      {form?.type === 'spending' ? (
        <SpendingForm entry={form.entry} periods={periods} onClose={close} />
      ) : null}
      {form?.type === 'moneyIn' ? (
        <MoneyInForm
          item={form.item}
          firstDate={periods.at(-1)?.startDate ?? period.startDate}
          onClose={close}
        />
      ) : null}
      {form?.type === 'period' ? (
        <PayPeriodForm period={period} periods={periods} onClose={close} />
      ) : null}
    </>
  );
}
