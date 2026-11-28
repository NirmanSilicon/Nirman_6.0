export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  bg: string;
  bgDashboard: string;
  surface: string;
  surfaceAlt: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textBrand: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  accent: string;
  tabBarBg: string;
  tabActiveBg: string;
}

export function getThemeColors(mode: ThemeMode): ThemeColors {
  if (mode === 'dark') {
    return {
      bg: '#121212',
      bgDashboard: '#121212',
      surface: '#121212',
      surfaceAlt: '#121212',
      surfaceMuted: '#121212',
      border: '#444444',
      text: '#E0E0E0',
      textBrand: '#E0E0E0',
      textMuted: '#B0B0B0',
      primary: '#888888',
      primaryText: '#121212',
      accent: '#888888',
      tabBarBg: '#121212',
      tabActiveBg: '#444444',
    };
  }
  return {
    bg: '#F4F7FA',
    bgDashboard: '#FAF9F6',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    surfaceMuted: '#F1F5F9',
    border: '#E2E8F0',
    text: '#0F172A',
    textBrand: '#0F294A',
    textMuted: '#64748B',
    primary: '#0F294A',
    primaryText: '#FFFFFF',
    accent: '#0284C7',
    tabBarBg: '#FFFFFF',
    tabActiveBg: '#EEF2FF',
  };
}
