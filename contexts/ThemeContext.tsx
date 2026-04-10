import React, { createContext, useCallback, useContext, useState } from 'react';
import { useColorScheme } from 'react-native';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  // Backgrounds
  background: string;
  surface: string;
  surfaceElevated: string;
  // Text
  text: string;
  textSecondary: string;
  textMuted: string;
  // Interactive
  primary: string;
  primarySubtle: string;
  primaryDim: string;
  // Primary action (CTA buttons — gold in dark, amber in light)
  action: string;
  // Borders
  border: string;
  // Components
  handle: string;
  iconBg: string;
  iconBgSelected: string;
  // Disabled state — for inactive buttons
  buttonDisabled: string;
  // Shadows
  shadow: string;
  // AI glow — soft ambient glow for AI-generated content cards
  aiGlow: string;
  // Success state — validation checkmarks, confirmed inputs
  success: string;
  // Error state — validation errors, destructive actions, recording indicator
  error: string;
}

// ─── Palettes ─────────────────────────────────────────────────────────────────

export const LIGHT: ThemeColors = {
  background: '#F0FDF9',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#94A3B8',
  primary: '#047857',
  primarySubtle: '#ECFDF5',
  primaryDim: '#D1FAE5',
  action: '#B45309',
  border: '#E2E8F0',
  handle: '#CBD5E1',
  iconBg: '#F0FDF9',
  iconBgSelected: '#D1FAE5',
  buttonDisabled: '#D1D5DB',
  shadow: 'rgba(15, 23, 42, 0.08)',
  aiGlow: 'rgba(192, 132, 252, 0.08)',
  success: '#059669',
  error: '#EF4444',
};

// ─── Deep Midnight × Champagne Gold ───────────────────────────────────────────
//
// Design philosophy: One accent, total commitment. Champagne Gold (#EAB308) is
// the single accent color — it marks everything interactive and active: selected
// borders, icon highlights, active toggles, checkmarks, AND the CTA button.
// This creates a coherent visual language where "gold = attention/action."
//
// Elevation hierarchy:
//   bg           #161433  ← Deep Midnight — screen backdrop
//   surface      #1E1B44  ← Muted Layer   — cards, inputs, bars
//   elevated     #252152  ← Lifted Layer  — modals, sheets
//
// Primary  (#EAB308): Champagne Gold — ALL active/selected states AND CTAs
// Body     (#94A3B8): Cool Slate     — reading text, secondary labels (not accent)
// Headings (#F1F5F9): Soft White     — avoids pure-white glow on dark
// Border   rgba(255,255,255,0.05)   — barely-there 1px definition
//
// Gold on dark backgrounds: use white text (#F1F5F9)
// Gold as button BACKGROUND: always use dark ink (#161433)
//
// Gold tuning options (swap primary/action to experiment):
//   #EAB308  ← Tailwind yellow-500 (original — too saturated)
//   #D4A843  ← Antique Gold (current) — warm, precious, 25% less saturated
//   #C9963A  ← Champagne Amber — deeper, more restrained
//   #D9B96A  ← Pale Champagne — very soft, sophisticated
//   #B8860B  ← Dark Amber (DarkGoldenrod) — richest, most "watch-like"
export const DARK: ThemeColors = {
  background: '#161433',
  surface: '#1E1B44',
  surfaceElevated: '#252152ff',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  primary: '#af710d',
  primarySubtle: 'rgba(212, 168, 67, 0.09)',
  primaryDim: 'rgba(212, 168, 67, 0.16)',
  action: '#af710d',
  border: 'rgba(255, 255, 255, 0.05)',
  handle: 'rgba(255, 255, 255, 0.18)',
  iconBg: 'rgba(212, 168, 67, 0.07)',
  iconBgSelected: 'rgba(212, 168, 67, 0.17)',
  buttonDisabled: '#252148',
  shadow: 'rgba(0, 0, 0, 0.75)',
  aiGlow: 'rgba(212, 168, 67, 0.09)',
  success: '#10B981',
  error: '#F87171',
};

// ─── Context ──────────────────────────────────────────────────────────────────

interface ThemeContextType {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  colors: ThemeColors;
  setPreference: (pref: ThemePreference) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  preference: 'system',
  resolved: 'light',
  colors: LIGHT,
  setPreference: () => { },
  cycleTheme: () => { },
});

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');

  const resolved: ResolvedTheme =
    preference === 'system'
      ? (systemScheme === 'dark' ? 'dark' : 'light')
      : preference;

  const colors = resolved === 'dark' ? DARK : LIGHT;

  const cycleTheme = useCallback(() => {
    setPreference(prev => {
      if (prev === 'system') return 'light';
      if (prev === 'light') return 'dark';
      return 'system';
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ preference, resolved, colors, setPreference, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useTheme(): ThemeContextType {
  return useContext(ThemeContext);
}
