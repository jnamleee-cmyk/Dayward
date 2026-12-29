import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

/** Runs on mount and whenever the app returns to the foreground. */
export function useAppActive(callback: () => void): void {
  const onActive = useEffectEvent(callback);

  useEffect(() => {
    onActive();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') onActive();
    });
    return () => subscription.remove();
  }, []);
}
