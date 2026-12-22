import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useDatabaseSetup } from '@/database/useDatabaseSetup';
import { configureNotifications } from '@/services/notifications';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';
import { useTheme } from '@/shared/hooks/useTheme';

void SplashScreen.preventAutoHideAsync();
configureNotifications();

export default function RootLayout() {
  const { navigation } = useTheme();
  const { status, retry } = useDatabaseSetup();

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hide();
  }, [status]);

  if (status === 'loading') return null;
  return (
    <ThemeProvider value={navigation}>
      <StatusBar style="auto" />
      {status === 'ready' ? (
        <Stack screenOptions={{ headerShown: false }} />
      ) : (
        <Screen>
          <EmptyState
            icon="exclamationmark.triangle"
            title="Could not open your data"
            message="Your records have not been deleted. Try again, and do not delete the app."
            action={<Button label="Try again" onPress={retry} />}
          />
        </Screen>
      )}
    </ThemeProvider>
  );
}
