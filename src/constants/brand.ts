export const Colors = {
  light: {
    primary: '#00728e',
    primaryDark: '#005f77',
    primaryLight: '#e6f4f7',
    gold: '#c9a84c',
    goldLight: '#fdf6e3',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    background: '#f8fafc',
    card: '#ffffff',
    border: '#e2e8f0',
    inputBg: '#f1f5f9',
    textPrimary: '#0f172a',
    textSecondary: '#64748b',
    textMuted: '#94a3b8',
    white: '#ffffff',
    overlay: 'rgba(0,0,0,0.4)',
  },
  dark: {
    primary: '#00a3c8',
    primaryDark: '#00728e',
    primaryLight: '#0f2a33',
    gold: '#c9a84c',
    goldLight: '#2a2010',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    background: '#0f172a',
    card: '#1e293b',
    border: '#334155',
    inputBg: '#1e293b',
    textPrimary: '#f8fafc',
    textSecondary: '#94a3b8',
    textMuted: '#64748b',
    white: '#ffffff',
    overlay: 'rgba(0,0,0,0.6)',
  },
} as const;

export const FontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  lg: 17,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
} as const;
