import { useState } from 'react';

import type { Card } from '@/database/schema';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';

import { CardForm } from './CardForm';
import { useCards } from './useCards';

export function CardsScreen() {
  const { cards, error } = useCards();
  const [editing, setEditing] = useState<{ card?: Card } | null>(null);
  const groups = [
    { title: 'Cards', items: cards.filter((card) => !card.archived) },
    { title: 'Archived', items: cards.filter((card) => card.archived) },
  ];

  return (
    <Screen>
      <Button label="Add card" onPress={() => setEditing({})} />
      {error ? <EmptyState icon="exclamationmark.triangle" title="Could not load cards" /> : null}
      {groups.map(({ title, items }) =>
        items.length > 0 ? (
          <ListSection key={title} title={title}>
            {items.map((card) => (
              <ListRow key={card.id} title={card.name} onPress={() => setEditing({ card })} />
            ))}
          </ListSection>
        ) : null,
      )}
      {editing ? <CardForm card={editing.card} onClose={() => setEditing(null)} /> : null}
    </Screen>
  );
}
