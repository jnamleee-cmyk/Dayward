import { AppText } from '@/shared/components/AppText';
import { ListRow, ListSection } from '@/shared/components/List';
import { formatCents } from '@/shared/utils/money';

import { useBills } from '../bills/useBills';
import type { Exclusion } from './spendingRepository';

type Props = {
  cardId: string;
  date: string;
  value: Exclusion[];
  onChange: (value: Exclusion[]) => void;
  error?: string;
};

/** Bills already counted in the bill share, ticked so a card total does not count them again. */
export function TickedBills({ cardId, date, value, onChange, error }: Props) {
  const { bills } = useBills(date);
  const ticked = (billId: string) => value.find((item) => item.billId === billId);
  const available = bills.filter((bill) => bill.status === 'active' || ticked(bill.id));
  const rows = [
    ...available.filter((bill) => bill.cardId === cardId),
    ...available.filter((bill) => bill.cardId !== cardId),
  ];
  const deleted = value.filter((item) => item.billId === null);
  if (rows.length === 0 && deleted.length === 0) return null;

  return (
    <>
      <ListSection title="Recurring bills in this total">
        {rows.map((bill) => {
          const exclusion = ticked(bill.id);
          return (
            <ListRow
              key={bill.id}
              title={bill.name}
              value={formatCents(exclusion?.amountCents ?? bill.amountCents)}
              checked={!!exclusion}
              onPress={() =>
                onChange(
                  exclusion
                    ? value.filter((item) => item !== exclusion)
                    : [...value, { billId: bill.id, amountCents: bill.amountCents }],
                )
              }
            />
          );
        })}
        {deleted.map((exclusion, index) => (
          <ListRow
            key={`deleted-${index}`}
            title="Deleted bill"
            value={formatCents(exclusion.amountCents)}
            checked
            onPress={() => onChange(value.filter((item) => item !== exclusion))}
          />
        ))}
      </ListSection>
      <AppText
        variant="caption"
        color={error ? 'danger' : 'textSecondary'}
        accessibilityRole={error ? 'alert' : undefined}
      >
        {error ?? 'Tick the bills included in the amount so they are not subtracted twice.'}
      </AppText>
    </>
  );
}
