import { useState } from 'react';

import type { Card } from '@/database/schema';
import { Button } from '@/shared/components/Button';
import { FormField } from '@/shared/components/FormField';
import { FormModal } from '@/shared/components/FormModal';
import { tryToSave } from '@/shared/utils/alerts';

import { createCard, updateCard } from './cardRepository';

export function CardForm({ card, onClose }: { card?: Card; onClose: () => void }) {
  const [name, setName] = useState(card?.name ?? '');
  const [error, setError] = useState<string>();

  const run = (write: () => void) => {
    if (tryToSave(write)) onClose();
  };

  function save() {
    const trimmed = name.trim();
    if (!trimmed) return setError('Enter a name');
    run(() => (card ? updateCard(card.id, { name: trimmed }) : createCard(trimmed)));
  }

  return (
    <FormModal title={card ? 'Edit card' : 'New card'} onCancel={onClose} onSave={save}>
      <FormField label="Name" value={name} onChangeText={setName} error={error} autoFocus />
      {card ? (
        <Button
          label={card.archived ? 'Restore card' : 'Archive card'}
          variant="plain"
          onPress={() => run(() => updateCard(card.id, { archived: !card.archived }))}
        />
      ) : null}
    </FormModal>
  );
}
