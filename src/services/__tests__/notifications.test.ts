import * as Notifications from 'expo-notifications';

import { replaceReminders } from '../notifications';

jest.mock('expo-notifications', () => ({
  IosAuthorizationStatus: {
    NOT_DETERMINED: 0,
    DENIED: 1,
    AUTHORIZED: 2,
    PROVISIONAL: 3,
    EPHEMERAL: 4,
  },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
}));

const mocked = jest.mocked(Notifications);
const permission = (status: number) =>
  ({ ios: { status } }) as Notifications.NotificationPermissionsStatus;
const reminder = (offsetMs: number) => ({
  id: 'bill:1',
  title: 'Rent',
  body: 'Due soon',
  date: new Date(Date.now() + offsetMs),
});

beforeEach(() => jest.resetAllMocks());

const pending = (...ids: string[]) =>
  mocked.getAllScheduledNotificationsAsync.mockResolvedValue(
    ids.map((identifier) => ({ identifier }) as Notifications.NotificationRequest),
  );

test('cancels stale reminders under the prefix and schedules the rest by id', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(permission(2));
  pending('bill:1', 'bill:old', 'other:1');
  const rent = reminder(60_000);
  await replaceReminders('bill:', [rent]);
  expect(mocked.cancelScheduledNotificationAsync.mock.calls).toEqual([['bill:old']]);
  expect(mocked.scheduleNotificationAsync.mock.calls).toEqual([
    [expect.objectContaining({ identifier: 'bill:1', trigger: { type: 'date', date: rent.date } })],
  ]);
});

test('asks for permission once there is something to schedule', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(permission(0));
  mocked.requestPermissionsAsync.mockResolvedValue(permission(2));
  pending();
  await replaceReminders('bill:', []);
  expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  await replaceReminders('bill:', [reminder(60_000)]);
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
});

test('does not ask again or schedule after a refusal', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(permission(1));
  pending();
  await replaceReminders('bill:', [reminder(60_000)]);
  expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('still works after an earlier call fails', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(permission(2));
  mocked.getAllScheduledNotificationsAsync.mockRejectedValueOnce(new Error('unavailable'));
  pending();
  await expect(replaceReminders('bill:', [])).rejects.toThrow();
  await expect(replaceReminders('bill:', [])).resolves.toBeUndefined();
});
