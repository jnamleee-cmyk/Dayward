import { EmptyState } from '@/shared/components/EmptyState';
import { Screen } from '@/shared/components/Screen';

export default function MoneyScreen() {
  return (
    <Screen>
      <EmptyState
        icon="dollarsign.circle"
        title="Nothing here yet"
        message="Paychecks, spending, and recurring bills will appear here."
      />
    </Screen>
  );
}
