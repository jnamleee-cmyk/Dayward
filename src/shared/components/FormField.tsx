import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { useTheme } from '@/shared/hooks/useTheme';
import { minTouchSize, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';

type Props = TextInputProps & { label: string; error?: string };

export function FormField({ label, error, style, ...input }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor={colors.textSecondary}
        {...input}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
          },
          style,
        ]}
      />
      {error ? (
        <AppText variant="caption" color="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  input: {
    minHeight: minTouchSize,
    fontSize: 17,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius,
    borderWidth: 1,
  },
});
