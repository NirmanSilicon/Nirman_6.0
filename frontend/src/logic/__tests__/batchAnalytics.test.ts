import { describe, expect, it } from 'vitest';
import type { DetectionBox } from '../../types/detection';
import {
  calculateBatchStats,
  computePercentage,
  formatPercentFormula,
} from '../batchAnalytics';

function makeTomato(label: DetectionBox['label'], id: string): DetectionBox {
  return {
    id,
    category: 'tomato',
    label,
    display_label: label.toUpperCase(),
    action_text: 'Act',
    nhb_stage_hint: null,
    pattern_type:
      label === 'ripe'
        ? 'criss_cross_grid'
        : label === 'near_ripe'
        ? 'slanting_lines'
        : 'polka_dots',
    confidence: 0.9,
    is_uncertain: false,
    bbox_norm: [0.1, 0.1, 0.2, 0.2],
  };
}

describe('batchAnalytics', () => {
  it('computes exact tomato counts, total, and percentage formula with 0-safe guard', () => {
    expect(computePercentage(5, 12)).toBe(41.7);
    expect(computePercentage(4, 12)).toBe(33.3);
    expect(computePercentage(3, 12)).toBe(25);
    expect(computePercentage(0, 0)).toBe(0);
    expect(formatPercentFormula(5, 12)).toBe('5 / 12 × 100 = 41.7%');
    expect(formatPercentFormula(0, 0)).toBe('0 / 0 × 100 = 0.0%');
  });

  it('aggregates floor-laid batch counts and percentages for ripe, near_ripe, and unripe', () => {
    const detections: DetectionBox[] = [
      makeTomato('ripe', 'r1'),
      makeTomato('ripe', 'r2'),
      makeTomato('ripe', 'r3'),
      makeTomato('ripe', 'r4'),
      makeTomato('ripe', 'r5'),
      makeTomato('near_ripe', 'n1'),
      makeTomato('near_ripe', 'n2'),
      makeTomato('near_ripe', 'n3'),
      makeTomato('near_ripe', 'n4'),
      makeTomato('unripe', 'u1'),
      makeTomato('unripe', 'u2'),
      makeTomato('unripe', 'u3'),
    ];

    const stats = calculateBatchStats(detections);
    expect(stats.ripeCount).toBe(5);
    expect(stats.nearRipeCount).toBe(4);
    expect(stats.unripeCount).toBe(3);
    expect(stats.totalTomatoes).toBe(12);
    expect(stats.ripePercent).toBe(41.7);
    expect(stats.nearRipePercent).toBe(33.3);
    expect(stats.unripePercent).toBe(25);
  });
});
