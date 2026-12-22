import * as Notifications from 'expo-notifications';

import { cancelReminder, isReminderPending, scheduleReminder } from '..';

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

test('schedules under the record id, so scheduling again replaces it', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(permission(2));
  const first = reminder(60_000);
  const moved = reminder(120_000);
  expect(await scheduleReminder(first)).toBe('scheduled');
  expect(await scheduleReminder(moved)).toBe('scheduled');
  expect(
    mocked.scheduleNotificationAsync.mock.calls.map(([request]) => [
      request.identifier,
      request.trigger,
    ]),
  ).toEqual([
    ['bill:1', { type: 'date', date: first.date }],
    ['bill:1', { type: 'date', date: moved.date }],
  ]);
  expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
});

test('asks for permission the first time', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(permission(0));
  mocked.requestPermissionsAsync.mockResolvedValue(permission(2));
  expect(await scheduleReminder(reminder(60_000))).toBe('scheduled');
});

test('does not ask again or schedule after a refusal', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(permission(1));
  expect(await scheduleReminder(reminder(60_000))).toBe('permission-denied');
  expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('moving a reminder into the past removes it', async () => {
  expect(await scheduleReminder(reminder(-1000))).toBe('in-past');
  expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('bill:1');
  expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('cancels and reports pending reminders by id', async () => {
  await cancelReminder('bill:1');
  expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('bill:1');
  mocked.getAllScheduledNotificationsAsync.mockResolvedValue([
    { identifier: 'bill:2' } as Notifications.NotificationRequest,
  ]);
  expect(await isReminderPending('bill:2')).toBe(true);
  expect(await isReminderPending('bill:1')).toBe(false);
});
