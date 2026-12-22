import type { ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { useTheme } from '@/shared/hooks/useTheme';
import { spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Screen } from './Screen';

type Props = {
  title: string;
  onCancel: () => void;
  onSave: () => void;
  saving?: boolean;
  children: ReactNode;
};

export function FormModal({ title, onCancel, onSave, saving = false, children }: Props) {
  const { colors } = useTheme();
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onCancel}>
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <Button label="Cancel" variant="plain" onPress={onCancel} />
        <AppText variant="label" accessibilityRole="header" style={styles.title} numberOfLines={1}>
          {title}
        </AppText>
        <Button label="Save" variant="plain" onPress={onSave} disabled={saving} />
      </View>
      <Screen>{children}</Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.sm },
  title: { flex: 1, textAlign: 'center' },
});
