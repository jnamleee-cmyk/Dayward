import { TabStack } from '@/shared/components/TabStack';

export default function MoneyLayout() {
  return (
    <TabStack>
      <TabStack.Screen name="index" options={{ title: 'Money' }} />
      <TabStack.Screen name="recurring" options={{ title: 'Recurring Bills' }} />
      <TabStack.Screen name="history" options={{ title: 'History' }} />
      <TabStack.Screen name="period/[id]" options={{ title: 'Paycheck' }} />
      <TabStack.Screen name="cards" options={{ title: 'Cards' }} />
    </TabStack>
  );
}
