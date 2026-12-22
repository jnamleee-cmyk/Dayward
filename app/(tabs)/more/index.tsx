import { useRouter } from 'expo-router';

import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';

export default function MoreScreen() {
  const router = useRouter();
  return (
    <Screen>
      <ListSection>
        <ListRow title="Goals" onPress={() => router.push('/more/goals')} />
        <ListRow title="Watch List" onPress={() => router.push('/more/watch-list')} />
        <ListRow title="Settings" onPress={() => router.push('/more/settings')} />
      </ListSection>
    </Screen>
  );
}
