import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import { migrateDatabase } from '@/database/migrate';

import RootLayout from '../../app/_layout';

jest.mock('@/database/client', () => ({ db: {} }));
jest.mock('@/database/migrate', () => ({ migrateDatabase: jest.fn() }));
jest.mock('@/services/notifications', () => ({ configureNotifications: jest.fn() }));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn(), hide: jest.fn() }));
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    ...jest.requireActual('expo-router'),
    Stack: () => <Text>App content</Text>,
  };
});

const migrate = jest.mocked(migrateDatabase);

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

test('keeps the splash screen up until migrations finish', async () => {
  let finish = () => {};
  migrate.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  await render(<RootLayout />);
  expect(screen.queryByText('App content')).toBeNull();
  expect(SplashScreen.hide).not.toHaveBeenCalled();

  finish();

  expect(await screen.findByText('App content')).toBeTruthy();
  expect(SplashScreen.hide).toHaveBeenCalled();
});

test('shows an error when migration fails and recovers on retry', async () => {
  migrate.mockRejectedValueOnce(new Error('disk full')).mockResolvedValueOnce();
  await render(<RootLayout />);
  expect(await screen.findByText('Could not open your data')).toBeTruthy();
  expect(screen.queryByText('App content')).toBeNull();
  expect(SplashScreen.hide).toHaveBeenCalled();

  await fireEvent.press(screen.getByText('Try again'));

  await waitFor(() => expect(screen.getByText('App content')).toBeTruthy());
  expect(migrate).toHaveBeenCalledTimes(2);
});
