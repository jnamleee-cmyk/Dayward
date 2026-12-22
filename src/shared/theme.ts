import { DarkTheme, DefaultTheme } from 'expo-router';

const light = {
  background: '#F2F2F7',
  surface: '#FFFFFF',
  border: '#D1D1D6',
  text: '#000000',
  textSecondary: '#636368',
  accent: '#0B6B57',
  onAccent: '#FFFFFF',
  danger: '#C4231A',
};

const dark: typeof light = {
  background: '#000000',
  surface: '#1C1C1E',
  border: '#38383A',
  text: '#FFFFFF',
  textSecondary: '#A1A1A8',
  accent: '#5CCBB0',
  onAccent: '#00201A',
  danger: '#FF6961',
};

export const colors = { light, dark };

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = 12;
export const minTouchSize = 44;

function navigationTheme(base: typeof DefaultTheme, palette: typeof light): typeof DefaultTheme {
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.surface,
      text: palette.text,
      border: palette.border,
    },
  };
}

export const navigationThemes = {
  light: navigationTheme(DefaultTheme, light),
  dark: navigationTheme(DarkTheme, dark),
};
