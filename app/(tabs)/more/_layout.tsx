import { TabStack } from '@/shared/components/TabStack';

export default function MoreLayout() {
  return (
    <TabStack>
      <TabStack.Screen name="index" options={{ title: 'More' }} />
      <TabStack.Screen name="goals" options={{ title: 'Goals' }} />
      <TabStack.Screen name="watch-list" options={{ title: 'Watch List' }} />
      <TabStack.Screen name="settings" options={{ title: 'Settings' }} />
      <TabStack.Screen name="diagnostics" options={{ title: 'Diagnostics' }} />
    </TabStack>
  );
}
