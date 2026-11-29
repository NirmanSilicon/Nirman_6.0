import type { DetectionLabel, PatternType } from '../types/detection';

export const CONFIDENCE_DROP_THRESHOLD = 0.30;
export const CONFIDENCE_UNCERTAIN_THRESHOLD = 0.55;
export const IOU_MATCH_THRESHOLD = 0.40;
export const TEMPORAL_WINDOW_SIZE = 3;
export const API_TIMEOUT_MS = 2500;
export const HEALTH_POLL_INTERVAL_MS = 5000;
export const SPEECH_COOLDOWN_MS = 3000;
export const HAPTIC_COOLDOWN_MS = 2000;

export const SURFACE_DARK_HEX = '#0F172A';

export interface StateTheme {
  surfaceHex: string;
  badgeBgHex: string;
  badgeInkHex: string;
  badgeBorderHex: string;
  accentHex: string;
  chartHex: string;
  inkHex: string;
  pattern: PatternType;
}

/**
 * Canonical Tomato Ripeness Pattern Mapping:
 * - RIPE -> Criss-Cross Grid ('criss_cross_grid')
 * - NEAR RIPE -> Slanting Lines ('slanting_lines')
 * - UNRIPE -> Polka Dots ('polka_dots')
 *
 * Colors satisfy WCAG 2.1 AA contrast on both light portal cards and #0F172A canvas pills.
 */
export const STATE_THEMES: Record<DetectionLabel, StateTheme> = {
  ripe: {
    surfaceHex: SURFACE_DARK_HEX,
    badgeBgHex: '#FFEDD5',
    badgeInkHex: '#9A3412',
    badgeBorderHex: '#C2410C',
    accentHex: '#FF7F3F',
    chartHex: '#C2410C',
    inkHex: '#FFFFFF',
    pattern: 'criss_cross_grid',
  },
  near_ripe: {
    surfaceHex: SURFACE_DARK_HEX,
    badgeBgHex: '#FEF3C7',
    badgeInkHex: '#854D0E',
    badgeBorderHex: '#B45309',
    accentHex: '#F0E442',
    chartHex: '#D97706',
    inkHex: '#FFFFFF',
    pattern: 'slanting_lines',
  },
  unripe: {
    surfaceHex: SURFACE_DARK_HEX,
    badgeBgHex: '#E0F2FE',
    badgeInkHex: '#075985',
    badgeBorderHex: '#0284C7',
    accentHex: '#56B4E9',
    chartHex: '#0284C7',
    inkHex: '#FFFFFF',
    pattern: 'polka_dots',
  },
  spot_or_blight_leaf: {
    surfaceHex: SURFACE_DARK_HEX,
    badgeBgHex: '#FCE7F3',
    badgeInkHex: '#86195E',
    badgeBorderHex: '#A21CAF',
    accentHex: '#CC79A7',
    chartHex: '#A21CAF',
    inkHex: '#FFFFFF',
    pattern: 'dashed_warning_triangle',
  },
  yellowing_or_viral_leaf: {
    surfaceHex: SURFACE_DARK_HEX,
    badgeBgHex: '#FCE7F3',
    badgeInkHex: '#86195E',
    badgeBorderHex: '#A21CAF',
    accentHex: '#CC79A7',
    chartHex: '#A21CAF',
    inkHex: '#FFFFFF',
    pattern: 'dashed_warning_triangle',
  },
  healthy_leaf: {
    surfaceHex: SURFACE_DARK_HEX,
    badgeBgHex: '#D1FAE5',
    badgeInkHex: '#065F46',
    badgeBorderHex: '#047857',
    accentHex: '#009E73',
    chartHex: '#047857',
    inkHex: '#FFFFFF',
    pattern: 'solid_healthy_ring',
  },
  uncertain: {
    surfaceHex: SURFACE_DARK_HEX,
    badgeBgHex: '#EDF2F7',
    badgeInkHex: '#0F172A',
    badgeBorderHex: '#64748B',
    accentHex: '#FFFFFF',
    chartHex: '#64748B',
    inkHex: '#FFFFFF',
    pattern: 'dashed_question',
  },
};

interface HudStyle {
  stroke: string;
  pillAccent: string;
  shortTag: string;
  dashed?: boolean;
}

export const HUD_STYLES: Record<PatternType, HudStyle> = {
  criss_cross_grid: {
    stroke: '#FF7F3F',
    pillAccent: '#FF7F3F',
    shortTag: 'RIPE',
  },
  slanting_lines: {
    stroke: '#F0E442',
    pillAccent: '#F0E442',
    shortTag: 'NEAR RIPE',
  },
  polka_dots: {
    stroke: '#56B4E9',
    pillAccent: '#56B4E9',
    shortTag: 'UNRIPE',
  },
  dashed_warning_triangle: {
    stroke: '#CC79A7',
    pillAccent: '#CC79A7',
    shortTag: 'LEAF ALERT',
    dashed: true,
  },
  solid_healthy_ring: {
    stroke: '#009E73',
    pillAccent: '#009E73',
    shortTag: 'HEALTHY',
  },
  dashed_question: {
    stroke: '#FFFFFF',
    pillAccent: '#FFFFFF',
    shortTag: 'PLEASE INSPECT',
    dashed: true,
  },
};

export const VIBRATION_PATTERNS: Record<DetectionLabel, number[] | null> = {
  unripe: [100],
  near_ripe: [100, 80, 100],
  ripe: [80, 60, 80, 60, 80],
  spot_or_blight_leaf: [250, 100, 250],
  yellowing_or_viral_leaf: [250, 100, 250],
  healthy_leaf: null,
  uncertain: null,
};
