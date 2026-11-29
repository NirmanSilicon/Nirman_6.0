import type { BatchSummaryStats, DetectionBox } from '../types/detection';

/**
 * Calculates percentage using the standard formula: (count / total) * 100,
 * rounded to 1 decimal place and safely guarded against divide-by-zero.
 */
export function computePercentage(count: number, total: number): number {
  if (total <= 0 || count <= 0) return 0;
  return Math.round(((count / total) * 100) * 10) / 10;
}

export function formatPercentFormula(count: number, total: number): string {
  if (total <= 0) return '0 / 0 × 100 = 0.0%';
  const pct = computePercentage(count, total).toFixed(1);
  return `${count} / ${total} × 100 = ${pct}%`;
}

/**
 * Summarizes floor-laid or cluster tomato detections into counts, total graded
 * tomatoes (ripe + near_ripe + unripe), and exact percentages per category.
 */
export function calculateBatchStats(detections: DetectionBox[]): BatchSummaryStats {
  let ripeCount = 0;
  let nearRipeCount = 0;
  let unripeCount = 0;
  let uncertainCount = 0;
  let leafAlertCount = 0;

  for (const det of detections) {
    if (det.label === 'ripe') {
      ripeCount += 1;
    } else if (det.label === 'near_ripe') {
      nearRipeCount += 1;
    } else if (det.label === 'unripe') {
      unripeCount += 1;
    } else if (det.label === 'uncertain') {
      uncertainCount += 1;
    } else if (
      det.label === 'spot_or_blight_leaf' ||
      det.label === 'yellowing_or_viral_leaf'
    ) {
      leafAlertCount += 1;
    }
  }

  const totalTomatoes = ripeCount + nearRipeCount + unripeCount;

  return {
    ripeCount,
    nearRipeCount,
    unripeCount,
    uncertainCount,
    leafAlertCount,
    totalTomatoes,
    ripePercent: computePercentage(ripeCount, totalTomatoes),
    nearRipePercent: computePercentage(nearRipeCount, totalTomatoes),
    unripePercent: computePercentage(unripeCount, totalTomatoes),
  };
}
