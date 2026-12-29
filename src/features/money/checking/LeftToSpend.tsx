import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/AppText';
import { spacing } from '@/shared/theme';
import { formatDate } from '@/shared/utils/dates';
import { formatCents } from '@/shared/utils/money';

export function LeftToSpend({ amountCents, endDate }: { amountCents: number; endDate: string }) {
  return (
    <View style={styles.container} accessible>
      <AppText variant="label" color="textSecondary">
        Left to spend
      </AppText>
      <AppText variant="display" color={amountCents < 0 ? 'danger' : 'text'}>
        {formatCents(amountCents)}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        Through {formatDate(endDate)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs },
});
