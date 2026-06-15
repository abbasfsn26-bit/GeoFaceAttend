import { useColorScheme } from 'react-native';
import { Colors, FontSize, Radius, Spacing } from '@/src/constants/brand';

export function useTheme() {
  const colorScheme = useColorScheme();

  const scheme: 'light' | 'dark' = colorScheme === 'dark' ? 'dark' : 'light';

  return {
    colors: Colors[scheme],
    fontSize: FontSize,
    radius: Radius,
    spacing: Spacing,
    isDark: scheme === 'dark',
  };
}
