import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

export default function GymScreen() {
  return (
    <Screen>
      <EmptyState
        icon="dumbbell"
        title="Nothing here yet"
        message="Check-ins, cost per visit, and your split will appear here."
      />
    </Screen>
  );
}
