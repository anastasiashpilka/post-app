/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#0F766E';
const tintColorDark = '#14B8A6';

export const Colors = {
  light: {
    text: '#18181B',
    background: '#FAFAFA',
    tint: tintColorLight,
    icon: '#71717A',
    tabIconDefault: '#A1A1AA',
    tabIconSelected: tintColorLight,
    primary: '#0F766E', // Teal
    secondary: '#0F766E', // Indigo
    accent: '#F59E0B', // Amber
    gradientStart: '#0F766E',
    gradientEnd: '#0F766E',
    surface: '#FFFFFF',
    border: '#E4E4E7',
    muted: '#71717A',
  },
  dark: {
    text: '#F1F5F9',
    background: '#1F2937',
    tint: tintColorDark,
    icon: '#94A3B8',
    tabIconDefault: '#64748B',
    tabIconSelected: tintColorDark,
    primary: '#10B981',
    secondary: '#10B981',
    accent: '#FBBF24',
    gradientStart: '#10B981',
    gradientEnd: '#10B981',
    surface: '#253040',
    border: '#374151',
    muted: '#94A3B8',
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
