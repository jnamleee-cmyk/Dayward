import { StyleSheet, Text, type TextProps } from 'react-native';

import { useTheme } from '@/shared/hooks/useTheme';

type Props = TextProps & {
  variant?: 'display' | 'title' | 'body' | 'label' | 'caption';
  color?: 'text' | 'textSecondary' | 'accent' | 'onAccent' | 'danger';
};

export function AppText({ variant = 'body', color = 'text', style, ...props }: Props) {
  const theme = useTheme();
  return <Text {...props} style={[styles[variant], { color: theme.colors[color] }, style]} />;
}

const styles = StyleSheet.create({
  display: { fontSize: 34, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '600' },
  body: { fontSize: 17 },
  label: { fontSize: 15, fontWeight: '600' },
  caption: { fontSize: 13 },
});
