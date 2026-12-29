import { useState } from 'react';

import { ChoiceField } from '@/shared/components/ChoiceField';
import { DateField } from '@/shared/components/DateField';
import { ErrorText } from '@/shared/components/ErrorText';
import { FormModal } from '@/shared/components/FormModal';
import { ListRow, ListSection } from '@/shared/components/List';
import { tryToSave } from '@/shared/utils/alerts';
import { formatDate, toLocalDate } from '@/shared/utils/dates';
import { formatCents, sumCents } from '@/shared/utils/money';

import type { UnpaidItem } from './cardBalances';
import { createCardPayment } from './cardRepository';
import { useCards } from './useCards';

type Props = { items: UnpaidItem[]; firstDate: string; onClose: () => void };

/** Records paying a card. Everything owed on it is ticked to start with. */
export function CardPaymentForm({ items, firstDate, onClose }: Props) {
  const { cards } = useCards();
  const [cardId, setCardId] = useState(items[0]?.cardId ?? '');
  const [skipped, setSkipped] = useState<string[]>([]);
  const [date, setDate] = useState(() => toLocalDate(new Date()));
  const [submitted, setSubmitted] = useState(false);

  const owing = cards
    .filter((card) => items.some((item) => item.cardId === card.id))
    .map((card) => ({ value: card.id, label: card.name }));
  const onCard = items.filter((item) => item.cardId === cardId);
  const paid = onCard.filter((item) => !skipped.includes(item.id));
  const totalCents = sumCents(paid);

  const today = toLocalDate(new Date());
  const dateError =
    date > today
      ? `Choose ${formatDate(today)} or earlier`
      : date < firstDate
        ? `Choose ${formatDate(firstDate)} or later`
        : undefined;
  const itemsError = paid.length === 0 ? 'Tick what this payment covers' : undefined;

  function save() {
    setSubmitted(true);
    if (dateError || itemsError) return;
    const ids = (type: UnpaidItem['type']) =>
      paid.filter((item) => item.type === type).map((item) => item.id);
    const saved = tryToSave(() =>
      createCardPayment({
        cardId,
        date,
        entryIds: ids('entry'),
        chargeIds: ids('charge'),
      }),
    );
    if (saved) onClose();
  }

  function toggle(id: string) {
    setSkipped(skipped.includes(id) ? skipped.filter((item) => item !== id) : [...skipped, id]);
  }

  return (
    <FormModal title="Pay a card" onCancel={onClose} onSave={save}>
      <ChoiceField label="Card" options={owing} value={cardId} onChange={setCardId} />
      <ListSection title="Covered by this payment">
        {onCard.map((item) => (
          <ListRow
            key={item.id}
            title={item.title}
            subtitle={formatDate(item.date)}
            value={formatCents(item.amountCents)}
            checked={!skipped.includes(item.id)}
            onPress={() => toggle(item.id)}
          />
        ))}
      </ListSection>
      <ErrorText>{submitted ? itemsError : undefined}</ErrorText>
      <ListSection>
        <ListRow title="Payment" value={formatCents(totalCents)} />
      </ListSection>
      <DateField
        label="Date paid"
        value={date}
        onChange={setDate}
        error={submitted ? dateError : undefined}
      />
    </FormModal>
  );
}
