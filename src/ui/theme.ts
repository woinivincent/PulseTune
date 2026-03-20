/**
 * theme.ts
 * Design tokens. Dark-first, audio-tool aesthetic.
 * All UI components must use these — no hardcoded hex values.
 */

export const COLORS = {
  // Backgrounds
  bg: '#0a0a0a',
  surface: '#141414',
  surfaceElevated: '#1c1c1c',
  border: '#2a2a2a',

  // Accent (cyan-green — precision instrument feel)
  accent: '#00e5a0',
  accentDim: '#00b07a',
  accentSubtle: '#002a20',

  // Danger / sharp
  danger: '#ff4444',
  dangerSubtle: '#3a0000',

  // Warning / flat
  warning: '#ffaa00',
  warningSubtle: '#2a1a00',

  // Text
  textPrimary: '#f0f0f0',
  textSecondary: '#888888',
  textDisabled: '#444444',

  // Beat indicator colours
  beatAccent: '#00e5a0',
  beatNormal: '#4488ff',
  beatSubdivision: '#2a2a3a',
  beatDropped: '#1a1a1a',

  // Subscription tiers
  tierFree: '#666666',
  tierTrial: '#4488ff',
  tierPro: '#ffd700',
} as const;

export const TYPOGRAPHY = {
  // Pitch display — big and readable
  pitchHz: { fontSize: 48, fontWeight: '700' as const, letterSpacing: -1 },
  pitchNote: { fontSize: 72, fontWeight: '800' as const, letterSpacing: -2 },
  pitchCents: { fontSize: 24, fontWeight: '500' as const },

  // BPM display
  bpmLarge: { fontSize: 64, fontWeight: '800' as const, letterSpacing: -2 },
  bpmLabel: { fontSize: 14, fontWeight: '400' as const, letterSpacing: 2 },

  // Body
  body: { fontSize: 16, fontWeight: '400' as const },
  bodySmall: { fontSize: 13, fontWeight: '400' as const },
  label: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 1.5 },
  caption: { fontSize: 11, fontWeight: '400' as const },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const RADII = {
  sm: 6,
  md: 10,
  lg: 16,
  full: 9999,
} as const;
