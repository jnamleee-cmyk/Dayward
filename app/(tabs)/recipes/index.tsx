import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

export default function RecipesScreen() {
  return (
    <Screen>
      <EmptyState
        icon="fork.knife"
        title="Nothing here yet"
        message="Dishes for the week and groceries will appear here."
      />
    </Screen>
  );
}
