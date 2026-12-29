import * as Notifications from 'expo-notifications';
import { useState } from 'react';

import { useAppActive } from '@/shared/hooks/useAppActive';

type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export type Reminder = {
  /** Derived from the record, e.g. `bill:<uuid>`. */
  id: string;
  title: string;
  body: string;
  date: Date;
};

// iOS hides notifications while the app is open unless a handler is set.
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function toPermission(status: Notifications.NotificationPermissionsStatus): NotificationPermission {
  const { AUTHORIZED, PROVISIONAL, EPHEMERAL, NOT_DETERMINED } =
    Notifications.IosAuthorizationStatus;
  switch (status.ios?.status) {
    case AUTHORIZED:
    case PROVISIONAL:
    case EPHEMERAL:
      return 'granted';
    case NOT_DETERMINED:
      return 'undetermined';
    default:
      return 'denied';
  }
}

async function getPermission(): Promise<NotificationPermission> {
  return toPermission(await Notifications.getPermissionsAsync());
}

// iOS prompts only once. After that, permission can only change in Settings.
async function ensurePermission(): Promise<boolean> {
  let permission = await getPermission();
  if (permission === 'undetermined') {
    permission = toPermission(await Notifications.requestPermissionsAsync());
  }
  return permission === 'granted';
}

function schedule({ id, title, body, date }: Reminder): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
  });
}

let lastReplacement: Promise<unknown> = Promise.resolve();

/**
 * Makes the pending reminders under a prefix match the given list. Calls run one at a time, so
 * overlapping updates cannot leave stale reminders behind.
 */
export function replaceReminders(prefix: string, reminders: Reminder[]): Promise<void> {
  const run = async () => {
    const wanted = new Set(reminders.map((reminder) => reminder.id));
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    const stale = pending
      .map(({ identifier }) => identifier)
      .filter((id) => id.startsWith(prefix) && !wanted.has(id));
    await Promise.all(stale.map((id) => Notifications.cancelScheduledNotificationAsync(id)));

    if (reminders.length > 0 && (await ensurePermission())) {
      await Promise.all(reminders.map(schedule));
    }
  };
  const result = lastReplacement.then(run, run);
  lastReplacement = result.catch(() => {});
  return result;
}

export function useNotificationPermission(): NotificationPermission | null {
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  // The iOS prompt also makes the app inactive, so this updates once it is answered.
  useAppActive(() => {
    getPermission().then(setPermission, () => setPermission(null));
  });
  return permission;
}
