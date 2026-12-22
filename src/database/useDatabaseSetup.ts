import { useEffect, useState } from 'react';

import { db } from './client';
import { migrateDatabase } from './migrate';

export function useDatabaseSetup() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    migrateDatabase(db)
      .then(() => setStatus('ready'))
      .catch((error: unknown) => {
        console.error('Database migration failed', error);
        setStatus('failed');
      });
  }, [attempt]);

  return { status, retry: () => setAttempt((current) => current + 1) };
}
