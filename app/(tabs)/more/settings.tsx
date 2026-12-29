import Constants from 'expo-constants';

import { ListRow, ListSection } from '@/shared/components/List';
import { Screen } from '@/shared/components/Screen';

export default function SettingsScreen() {
  return (
    <Screen>
      <ListSection>
        <ListRow title="Version" value={Constants.expoConfig?.version ?? 'Unknown'} />
      </ListSection>
    </Screen>
  );
}
