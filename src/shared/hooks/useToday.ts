import { useState } from 'react';

import { useAppActive } from '@/shared/hooks/useAppActive';
import { toLocalDate } from '@/shared/utils/dates';

/** Today's date, refreshed when the app is reopened on a later day. */
export function useToday(): string {
  const [today, setToday] = useState(() => toLocalDate(new Date()));
  useAppActive(() => setToday(toLocalDate(new Date())));
  return today;
}
