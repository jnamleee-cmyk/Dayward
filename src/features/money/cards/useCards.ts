import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { cardsQuery } from './cardRepository';

export function useCards() {
  const { data, error } = useLiveQuery(cardsQuery());
  return { cards: data, error };
}

/** Choices for a form. An archived card stays only if it is already selected. */
export function useCardOptions(noCardLabel: string, selectedId?: string | null) {
  const { cards } = useCards();
  return [
    { value: null, label: noCardLabel },
    ...cards
      .filter((card) => !card.archived || card.id === selectedId)
      .map((card) => ({ value: card.id, label: card.name })),
  ];
}
