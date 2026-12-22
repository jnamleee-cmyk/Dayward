import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/shared/hooks/useTheme';
import { minTouchSize, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'plain' | 'danger';
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', disabled = false }: Props) {
  const { colors } = useTheme();
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isPrimary && { backgroundColor: colors.accent },
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <AppText
        variant="label"
        color={isPrimary ? 'onAccent' : variant === 'danger' ? 'danger' : 'accent'}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius,
  },
  dimmed: { opacity: 0.5 },
});
