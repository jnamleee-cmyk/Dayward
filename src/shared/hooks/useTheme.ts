import { useColorScheme } from 'react-native';

import { colors, navigationThemes } from '@/shared/theme';

export function useTheme() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { colors: colors[scheme], navigation: navigationThemes[scheme] };
}
