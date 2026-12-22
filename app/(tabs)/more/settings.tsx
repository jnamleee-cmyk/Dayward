import Constants from 'expo-constants';
import { useRouter } from 'expo-router';

import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';

export default function SettingsScreen() {
  const router = useRouter();
  return (
    <Screen>
      <ListSection>
        <ListRow title="Diagnostics" onPress={() => router.push('/more/diagnostics')} />
        <ListRow title="Version" value={Constants.expoConfig?.version ?? 'Unknown'} />
      </ListSection>
    </Screen>
  );
}
