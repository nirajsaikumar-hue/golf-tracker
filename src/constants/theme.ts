// ─────────────────────────────────────────────
// Golf Practice Tracker — Design Tokens
// ─────────────────────────────────────────────

export const Colors = {
  // Backgrounds
  background: '#F8FAFC', // light gray background
  card: '#FFFFFF', // white cards
  cardElevated: '#F1F5F9', // slightly off-white for elevation
  border: '#E2E8F0', // light border
  borderLight: '#CBD5E1', // slightly darker border

  // Accents
  accent: '#00D4AA',
  accentDark: '#00A882',
  accentGlow: 'rgba(0, 212, 170, 0.15)',
  gold: '#F59E0B', // darker gold for light theme
  goldDark: '#D97706',
  goldGlow: 'rgba(245, 158, 11, 0.15)',

  // Rating Colors
  good: '#16A34A', // slightly darker green for contrast
  goodBg: 'rgba(22, 163, 74, 0.15)',
  okay: '#D97706', // darker amber
  okayBg: 'rgba(217, 119, 6, 0.15)',
  ugly: '#DC2626', // darker red
  uglyBg: 'rgba(220, 38, 38, 0.15)',

  // Text
  textPrimary: '#0F172A', // dark text
  textSecondary: '#475569', // gray text
  textMuted: '#64748B', // lighter gray text
  textAccent: '#00A882',

  // Target Diagram
  targetCenter: '#00D4AA',
  targetRing1: '#22C55E',
  targetRing2: '#F59E0B',
  targetRing3: '#EF4444',
  targetZoneHover: 'rgba(0, 212, 170, 0.15)',
  targetZoneSelected: 'rgba(0, 212, 170, 0.3)',

  // Navigation
  stepActive: '#00D4AA',
  stepInactive: '#E2E8F0', // light gray
  stepDone: '#00A882',

  // Overlay
  overlay: 'rgba(0,0,0,0.3)',
  white: '#FFFFFF',
  transparent: 'transparent',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,
};

export const Typography = {
  displayLarge: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  displayMedium: { fontSize: 26, fontWeight: '700' as const, letterSpacing: -0.3 },
  headingLarge: { fontSize: 22, fontWeight: '700' as const },
  headingMedium: { fontSize: 18, fontWeight: '600' as const },
  headingSmall: { fontSize: 16, fontWeight: '600' as const },
  bodyLarge: { fontSize: 15, fontWeight: '400' as const },
  bodyMedium: { fontSize: 13, fontWeight: '400' as const },
  bodySmall: { fontSize: 11, fontWeight: '400' as const },
  label: { fontSize: 12, fontWeight: '500' as const, letterSpacing: 0.5 },
  caption: { fontSize: 10, fontWeight: '400' as const, letterSpacing: 0.3 },
};

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 28,
  full: 999,
};

export const Shadow = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  accent: {
    shadowColor: '#00D4AA',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
};
