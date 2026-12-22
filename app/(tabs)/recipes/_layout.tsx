import { TabStack } from '@/shared/components/TabStack';

export default function RecipesLayout() {
  return (
    <TabStack>
      <TabStack.Screen name="index" options={{ title: 'Recipes' }} />
    </TabStack>
  );
}
