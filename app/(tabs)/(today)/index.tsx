import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

export default function TodayScreen() {
  return (
    <Screen>
      <EmptyState
        icon="sun.max"
        title="Nothing here yet"
        message="Your daily summary will appear here."
      />
    </Screen>
  );
}
