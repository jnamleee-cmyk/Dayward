import { TabStack } from '@/shared/components/TabStack';

export default function TodayLayout() {
  return (
    <TabStack>
      <TabStack.Screen name="index" options={{ title: 'Today' }} />
    </TabStack>
  );
}
