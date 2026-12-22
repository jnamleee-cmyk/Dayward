import { TabStack } from '@/shared/components/TabStack';

export default function GymLayout() {
  return (
    <TabStack>
      <TabStack.Screen name="index" options={{ title: 'Gym' }} />
    </TabStack>
  );
}
