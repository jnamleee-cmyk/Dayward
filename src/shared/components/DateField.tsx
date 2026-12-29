import DateTimePicker from '@react-native-community/datetimepicker';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/shared/hooks/useTheme';
import { minTouchSize, spacing } from '@/shared/theme';
import { toDate, toLocalDate } from '@/shared/utils/dates';

import { AppText } from './AppText';
import { ErrorText } from './ErrorText';

type Props = {
  label: string;
  value: string;
  onChange: (date: string) => void;
  error?: string;
};

export function DateField({ label, value, onChange, error }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <View style={styles.row}>
        <AppText variant="label">{label}</AppText>
        <DateTimePicker
          accessibilityLabel={label}
          mode="date"
          display="compact"
          accentColor={colors.accent}
          value={toDate(value)}
          onValueChange={(_event, date) => onChange(toLocalDate(date))}
        />
      </View>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  row: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
