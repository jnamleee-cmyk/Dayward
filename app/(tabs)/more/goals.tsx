import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

export default function GoalsScreen() {
  return (
    <Screen>
      <EmptyState
        icon="target"
        title="Nothing here yet"
        message="Your goals board will appear here."
      />
    </Screen>
  );
}
