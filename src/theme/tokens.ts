// Design tokens per DESIGN.md §3 — the single source of color truth.
// Never hardcode hex values in screens; import from here.

export type ColorScheme = 'light' | 'dark';

export type SeverityLevel = 'low' | 'moderate' | 'high' | 'critical';

export type SeverityTokens = {
  fg: string;
  bg: string;
  icon: string; // Ionicons glyph name
  guidance: string;
};

export type ThemeTokens = {
  // Core surfaces & ink
  bgCanvas: string;
  bgSurface: string;
  bgSurfaceSubtle: string;
  borderDefault: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  // Brand anchor (Vembanad estuary blue-teal)
  brandPrimary: string;
  brandPrimaryPressed: string;
  brandTint: string;

  // Severity tiers
  severity: Record<SeverityLevel, SeverityTokens>;

  // Grievance lifecycle status colors
  statusSubmitted: string;
  statusInvestigating: string;
  statusActionTaken: string;
  statusResolved: string;

  // Danger
  danger: string;
};

export const lightTokens: ThemeTokens = {
  bgCanvas: '#F4F6F8',
  bgSurface: '#FFFFFF',
  bgSurfaceSubtle: '#EDF1F5',
  borderDefault: '#DCE3EA',
  borderStrong: '#B8C5D2',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#526071',
  textInverse: '#FFFFFF',

  brandPrimary: '#0B4F6C',
  brandPrimaryPressed: '#083B52',
  brandTint: '#E6F1F6',

  severity: {
    low: { fg: '#0F7657', bg: '#E7F6F0', icon: 'checkmark-circle', guidance: 'Safe for drinking & irrigation' },
    moderate: { fg: '#92590A', bg: '#FEF6E6', icon: 'alert-circle', guidance: 'Monitor canal intake' },
    high: { fg: '#C84B2F', bg: '#FCEEEB', icon: 'warning', guidance: 'Brackish intrusion — avoid drinking' },
    critical: { fg: '#B91C1C', bg: '#FDECEC', icon: 'close-circle', guidance: 'Severe salinity alert' },
  },

  statusSubmitted: '#0B4F6C',
  statusInvestigating: '#B9770E',
  statusActionTaken: '#0F7657',
  statusResolved: '#34A853',
  danger: '#B91C1C',
};

export const darkTokens: ThemeTokens = {
  bgCanvas: '#0A1118',
  bgSurface: '#121C27',
  bgSurfaceSubtle: '#182432',
  borderDefault: '#223040',
  borderStrong: '#33475C',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#8294A8',
  textInverse: '#0A1118',

  brandPrimary: '#38BDF8',
  brandPrimaryPressed: '#0EA5E9',
  brandTint: '#0F293A',

  severity: {
    low: { fg: '#34D399', bg: '#0B2A22', icon: 'checkmark-circle', guidance: 'Safe for drinking & irrigation' },
    moderate: { fg: '#FBBF24', bg: '#2B210B', icon: 'alert-circle', guidance: 'Monitor canal intake' },
    high: { fg: '#FB923C', bg: '#2E1912', icon: 'warning', guidance: 'Brackish intrusion — avoid drinking' },
    critical: { fg: '#F87171', bg: '#2D1215', icon: 'close-circle', guidance: 'Severe salinity alert' },
  },

  statusSubmitted: '#38BDF8',
  statusInvestigating: '#FBBF24',
  statusActionTaken: '#34D399',
  statusResolved: '#4ADE80',
  danger: '#F87171',
};

export function getTokens(scheme: ColorScheme): ThemeTokens {
  return scheme === 'light' ? lightTokens : darkTokens;
}

// Maps a risk_level prediction value to a severity tier.
export function riskLevelToSeverity(level?: string): SeverityLevel {
  switch (level) {
    case 'Low':
      return 'low';
    case 'Moderate':
      return 'moderate';
    case 'High':
      return 'high';
    case 'Critical':
      return 'critical';
    default:
      return 'moderate';
  }
}

// Type scale (DESIGN.md §4)
export const Type = {
  heroMetric: { fontSize: 40, lineHeight: 46, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
  screenTitle: { fontSize: 24, lineHeight: 30, fontWeight: '700' as const, letterSpacing: -0.4 },
  cardMetric: { fontSize: 24, lineHeight: 28, fontWeight: '700' as const, fontVariant: ['tabular-nums' as const] },
  sectionTitle: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.2 },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, fontVariant: ['tabular-nums' as const] },
};

// Radii (DESIGN.md §5)
export const Radius = { sm: 8, md: 12, lg: 16, full: 9999 } as const;

// Spacing grid (DESIGN.md §5)
export const Space = { xs: 4, sm: 8, md: 12, base: 16, lg: 20, xl: 24, xxl: 32 } as const;
