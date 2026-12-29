import { SymbolView } from 'expo-symbols';
import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/shared/hooks/useTheme';
import { minTouchSize, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';

export function ListSection({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      {title ? (
        <AppText variant="label" color="textSecondary" accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      <View style={[styles.rows, { backgroundColor: colors.surface }]}>
        {Children.toArray(children).map((child, index) => (
          <View
            key={index}
            style={index > 0 && [styles.divider, { borderTopColor: colors.border }]}
          >
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  value?: string;
  /** Shows a checkbox instead of an arrow. */
  checked?: boolean;
  onPress?: () => void;
};

export function ListRow({ title, subtitle, value, checked, onPress }: RowProps) {
  const { colors } = useTheme();
  const content = (
    <>
      <View style={styles.main}>
        <AppText>{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color="textSecondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? <AppText color="textSecondary">{value}</AppText> : null}
      {checked !== undefined ? (
        <SymbolView
          name={checked ? 'checkmark.circle.fill' : 'circle'}
          size={22}
          tintColor={checked ? colors.accent : colors.textSecondary}
        />
      ) : onPress ? (
        <SymbolView name="chevron.right" size={14} tintColor={colors.textSecondary} />
      ) : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole={checked === undefined ? 'button' : 'checkbox'}
      accessibilityState={checked === undefined ? undefined : { checked }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  rows: { borderRadius: radius, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  row: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  main: { flex: 1, gap: 2 },
  pressed: { opacity: 0.5 },
});
