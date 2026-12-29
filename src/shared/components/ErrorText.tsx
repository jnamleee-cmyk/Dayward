import { AppText } from './AppText';

export function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <AppText variant="caption" color="danger" accessibilityRole="alert">
      {children}
    </AppText>
  );
}
