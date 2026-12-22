import { useState } from 'react';
import { Alert, Linking } from 'react-native';

import { cancelReminder, isReminderPending, scheduleReminder } from '@/services/notifications';
import { Button } from '@/shared/components/Button';
import { ListRow, ListSection } from '@/shared/components/List';

const REMINDER_ID = 'diagnostics:test';

export function ReminderDiagnostics() {
  const [status, setStatus] = useState('Not checked');

  async function run(action: () => Promise<string>) {
    try {
      setStatus(await action());
    } catch {
      setStatus('Failed');
    }
  }

  const schedule = (seconds: number) =>
    run(async () => {
      const date = new Date(Date.now() + seconds * 1000);
      const result = await scheduleReminder({
        id: REMINDER_ID,
        title: 'Dayward test reminder',
        body: 'Local notifications are working.',
        date,
      });
      if (result === 'permission-denied') {
        Alert.alert('Notifications are off', 'Turn them on for Dayward in iOS Settings.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => void Linking.openSettings() },
        ]);
        return 'Notifications are off';
      }
      return `Due at ${date.toLocaleTimeString()}`;
    });

  return (
    <ListSection title="Reminder">
      <ListRow title="Status" value={status} />
      <Button label="Remind me in 1 minute" variant="plain" onPress={() => schedule(60)} />
      <Button label="Move it to 3 minutes from now" variant="plain" onPress={() => schedule(180)} />
      <Button
        label="Check whether it is pending"
        variant="plain"
        onPress={() =>
          run(async () => ((await isReminderPending(REMINDER_ID)) ? 'Pending' : 'None pending'))
        }
      />
      <Button
        label="Cancel reminder"
        variant="danger"
        onPress={() =>
          run(async () => {
            await cancelReminder(REMINDER_ID);
            return 'Cancelled';
          })
        }
      />
    </ListSection>
  );
}
