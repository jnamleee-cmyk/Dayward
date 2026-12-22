import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';

export function TabStack({ children }: Pick<ComponentProps<typeof Stack>, 'children'>) {
  return <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>{children}</Stack>;
}

TabStack.Screen = Stack.Screen;
