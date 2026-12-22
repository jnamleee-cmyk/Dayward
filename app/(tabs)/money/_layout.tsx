import { TabStack } from '@/shared/components/TabStack';

export default function MoneyLayout() {
  return (
    <TabStack>
      <TabStack.Screen name="index" options={{ title: 'Money' }} />
    </TabStack>
  );
}
