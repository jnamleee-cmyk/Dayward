import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

export default function WatchListScreen() {
  return (
    <Screen>
      <EmptyState
        icon="film"
        title="Nothing here yet"
        message="Movies and shows will appear here."
      />
    </Screen>
  );
}
