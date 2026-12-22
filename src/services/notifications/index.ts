import * as Notifications from 'expo-notifications';

type NotificationPermission = 'granted' | 'denied' | 'undetermined';
export type ScheduleResult = 'scheduled' | 'permission-denied' | 'in-past';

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

async function getNotificationPermission(): Promise<NotificationPermission> {
  return toPermission(await Notifications.getPermissionsAsync());
}

// iOS prompts only once. After that, permission can only change in Settings.
async function ensurePermission(): Promise<boolean> {
  let permission = await getNotificationPermission();
  if (permission === 'undetermined') {
    permission = toPermission(await Notifications.requestPermissionsAsync());
  }
  return permission === 'granted';
}

/** Replaces any pending reminder with the same id. A past date only cancels it. */
export async function scheduleReminder({
  id,
  title,
  body,
  date,
}: Reminder): Promise<ScheduleResult> {
  if (date.getTime() <= Date.now()) {
    await cancelReminder(id);
    return 'in-past';
  }
  if (!(await ensurePermission())) return 'permission-denied';
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
  });
  return 'scheduled';
}

export async function cancelReminder(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id);
}

export async function isReminderPending(id: string): Promise<boolean> {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  return pending.some((request) => request.identifier === id);
}
