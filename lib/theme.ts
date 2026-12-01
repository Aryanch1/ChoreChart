import { useWindowDimensions } from 'react-native';

/**
 * ChoreChart design tokens — one consistent system for the whole app.
 *
 * Identity: "kitchen corkboard / chore chart on the fridge door".
 * Warm cream paper (#FFF9EF) is the ground, cherry red (#D64545) the
 * ONE strong theme colour, sage (#7FB069) a small secondary accent
 * used only for fairness bars and Done states, on warm ink (#2D2A26).
 * Navigation is a flat labelled bottom tab bar (Today | Week |
 * Household | Settings) — no top segmented tabs, no left rail as
 * primary nav, no floating glass pill tab bar. Home leads with the
 * Today DECK (stacked chore cards, top card full, next peeking) plus a
 * small today-progress pill and a fairness snapshot strip — no photo
 * hero, no ring hero, no poster type, no ledger, no grid dashboard.
 * Detail screens are full-screen takeovers with a big cherry-red
 * header banner. Baloo 2 (700/800) is the display face.
 *
 * Deliberately unlike PackPal (app #17): warm sand #F5EFE4 + deep
 * teal #0F766E, Zilla Slab, TOP segmented tabs + left rail, typographic
 * hero + countdown + suitcase-fill, paper-plane refresh.
 */
export const palette = {
  // Warm cream paper — the ground.
  ground: '#FFF9EF',
  groundDeep: '#F6EBD8',
  // Cherry red — the ONE theme colour.
  cherry: '#D64545',
  cherryDeep: '#B23333',
  cherrySoft: '#FDECEC',
  cherryPale: '#FFF5F2',
  // Sage — small secondary accent: fairness bars, Done states.
  sage: '#7FB069',
  sageDeep: '#5E8F4C',
  sageSoft: '#EAF3E4',
  // Ink.
  ink: '#2D2A26',
  inkSoft: '#4A443C',
  inkLight: '#6B645A',
  // Status colors.
  ok: '#7FB069',
  okSoft: '#EAF3E4',
  warn: '#D97706',
  warnSoft: '#FEF3C7',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  success: '#5E8F4C',
  successSoft: '#EAF3E4',
  // Surfaces.
  body: '#4A443C',
  muted: '#9A9184',
  line: 'rgba(45, 42, 38, 0.12)',
  surface: '#FFFFFF',
  glass: 'rgba(255, 255, 255, 0.62)',
  glassStrong: 'rgba(255, 255, 255, 0.88)',
  sheet: 'rgba(255, 255, 255, 0.94)',
  aurora: ['#FFF9EF', '#FFF5F2', '#EAF3E4'] as const,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 12,
  md: 18,
  card: 30,
  sheet: 38,
  pill: 999,
  input: 24,
} as const;

/**
 * Display typeface — Baloo 2 (bundled via
 * @expo-google-fonts/baloo-2, loaded in app/_layout.tsx).
 * Used for headlines, screen titles and big numbers; body text stays
 * on the system font.
 */
export const font = {
  display: 'Baloo2_700Bold',
  displayHeavy: 'Baloo2_800ExtraBold',
  bold: 'Baloo2_700Bold',
} as const;

export const type = {
  display: { fontFamily: font.displayHeavy, fontSize: 38, lineHeight: 42, letterSpacing: 0.2 },
  displayWide: { fontFamily: font.displayHeavy, fontSize: 50, lineHeight: 54, letterSpacing: 0.2 },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 30, letterSpacing: 0.2 },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '700' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.6 },
  label: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 1.1 },
} as const;

export const shadows = {
  card: {
    shadowColor: '#2D2A26',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
  glow: {
    shadowColor: '#D64545',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 8,
  },
  float: {
    shadowColor: '#2D2A26',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;

export type Breakpoint = 'compact' | 'medium' | 'wide' | 'desktop';

export interface Responsive {
  breakpoint: Breakpoint;
  width: number;
  contentMaxWidth: number;
  pad: number;
  columns: number;
  twoPane: boolean;
  display: typeof type.display | typeof type.displayWide;
}

export function useResponsive(): Responsive {
  const { width } = useWindowDimensions();
  if (width < 600) {
    return { breakpoint: 'compact', width, contentMaxWidth: width, pad: 20, columns: 1, twoPane: false, display: type.display };
  }
  if (width < 840) {
    return { breakpoint: 'medium', width, contentMaxWidth: 640, pad: 28, columns: 1, twoPane: false, display: type.displayWide };
  }
  if (width < 1280) {
    return { breakpoint: 'wide', width, contentMaxWidth: 1024, pad: 32, columns: 2, twoPane: true, display: type.displayWide };
  }
  return { breakpoint: 'desktop', width, contentMaxWidth: 1120, pad: 40, columns: 3, twoPane: true, display: type.displayWide };
}
