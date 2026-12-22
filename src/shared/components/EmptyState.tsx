import { type SFSymbol, SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/shared/hooks/useTheme';
import { spacing } from '@/shared/theme';

import { AppText } from './AppText';

type Props = { icon: SFSymbol; title: string; message?: string; action?: ReactNode };

export function EmptyState({ icon, title, message, action }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <SymbolView name={icon} size={40} tintColor={colors.textSecondary} />
      <AppText variant="title" style={styles.centered}>
        {title}
      </AppText>
      {message ? (
        <AppText color="textSecondary" style={styles.centered}>
          {message}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  centered: { textAlign: 'center' },
});
