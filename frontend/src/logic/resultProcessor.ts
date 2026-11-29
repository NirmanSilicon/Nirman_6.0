import {
  CONFIDENCE_DROP_THRESHOLD,
  CONFIDENCE_UNCERTAIN_THRESHOLD,
  IOU_MATCH_THRESHOLD,
  STATE_THEMES,
  TEMPORAL_WINDOW_SIZE,
} from '../constants/designTokens';
import { formatSummaryVoiceCue, getLabelCopy } from '../constants/translations';
import type {
  AppLanguage,
  DetectionBox,
  DetectionLabel,
  MarketGoal,
  ScanMode,
  SceneSummary,
} from '../types/detection';

interface ProcessFrameOptions {
  language: AppLanguage;
  marketGoal: MarketGoal;
  scanMode: ScanMode;
}

interface TrackedObject {
  trackId: string;
  category: DetectionBox['category'];
  bbox_norm: [number, number, number, number];
  labelHistory: DetectionLabel[];
  stableLabel: DetectionLabel;
  missedFrames: number;
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function sanitizeBbox(
  bbox: [number, number, number, number]
): [number, number, number, number] | null {
  const x1 = clampUnit(bbox[0]);
  const y1 = clampUnit(bbox[1]);
  const x2 = clampUnit(bbox[2]);
  const y2 = clampUnit(bbox[3]);
  if (x2 <= x1 || y2 <= y1) return null;
  return [x1, y1, x2, y2];
}

export function computeIoU(
  a: [number, number, number, number],
  b: [number, number, number, number]
): number {
  const interX1 = Math.max(a[0], b[0]);
  const interY1 = Math.max(a[1], b[1]);
  const interX2 = Math.min(a[2], b[2]);
  const interY2 = Math.min(a[3], b[3]);

  const interW = Math.max(0, interX2 - interX1);
  const interH = Math.max(0, interY2 - interY1);
  const interArea = interW * interH;
  if (interArea <= 0) return 0;

  const areaA = Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]);
  const areaB = Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
  const unionArea = areaA + areaB - interArea;
  if (unionArea <= 0) return 0;

  return interArea / unionArea;
}

function pickMajorityLabel(
  history: DetectionLabel[],
  fallbackLabel: DetectionLabel
): DetectionLabel {
  const counts = new Map<DetectionLabel, number>();
  for (const label of history) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  for (const [label, count] of counts.entries()) {
    if (count >= 2) {
      return label;
    }
  }

  return fallbackLabel;
}

/**
 * Stateful Stage 4 processor implementing:
 * 1) Confidence & bbox sanitization + ScanMode filtering
 * 2) Two-tier confidence gate (<0.30 drop, 0.30-0.55 uncertain PLEASE INSPECT)
 * 3) 3-frame IoU >= 0.40 temporal smoothing with monotonic unique track IDs
 * 4) Dynamic NHB Market Goal & i18n copy remapping
 */
export function createResultProcessor() {
  let tracks: TrackedObject[] = [];
  let nextTrackNum = 1;

  function reset() {
    tracks = [];
    nextTrackNum = 1;
  }

  function processFrame(
    rawDetections: DetectionBox[],
    options: ProcessFrameOptions
  ): { detections: DetectionBox[]; summary: SceneSummary } {
    const { language, marketGoal, scanMode } = options;

    const matchedTrackIndices = new Set<number>();
    const nextTracks: TrackedObject[] = [];
    const output: DetectionBox[] = [];

    for (const det of rawDetections) {
      if (det.confidence < CONFIDENCE_DROP_THRESHOLD) continue;
      if (scanMode === 'tomato' && det.category !== 'tomato') continue;
      if (scanMode === 'leaf' && det.category !== 'leaf') continue;

      const cleanBbox = sanitizeBbox(det.bbox_norm);
      if (!cleanBbox) continue;

      const effectiveLabel: DetectionLabel =
        det.is_uncertain || det.confidence < CONFIDENCE_UNCERTAIN_THRESHOLD
          ? 'uncertain'
          : det.label;

      let bestTrackIdx = -1;
      let bestIoU = IOU_MATCH_THRESHOLD;

      for (let i = 0; i < tracks.length; i++) {
        if (matchedTrackIndices.has(i)) continue;
        if (tracks[i].category !== det.category) continue;
        const iou = computeIoU(tracks[i].bbox_norm, cleanBbox);
        if (iou >= bestIoU) {
          bestIoU = iou;
          bestTrackIdx = i;
        }
      }

      let track: TrackedObject;
      if (bestTrackIdx >= 0) {
        matchedTrackIndices.add(bestTrackIdx);
        const existing = tracks[bestTrackIdx];
        const history = [...existing.labelHistory, effectiveLabel].slice(-TEMPORAL_WINDOW_SIZE);
        const stableLabel = pickMajorityLabel(history, existing.stableLabel);
        track = {
          trackId: existing.trackId,
          category: det.category,
          bbox_norm: cleanBbox,
          labelHistory: history,
          stableLabel,
          missedFrames: 0,
        };
      } else {
        track = {
          trackId: `track-${nextTrackNum++}`,
          category: det.category,
          bbox_norm: cleanBbox,
          labelHistory: [effectiveLabel],
          stableLabel: effectiveLabel,
          missedFrames: 0,
        };
      }

      nextTracks.push(track);

      const copy = getLabelCopy(language, track.stableLabel, marketGoal);
      const patternType = STATE_THEMES[track.stableLabel].pattern;

      output.push({
        ...det,
        id: track.trackId,
        bbox_norm: cleanBbox,
        label: track.stableLabel,
        display_label: copy.displayLabel,
        action_text: copy.actionText,
        nhb_stage_hint: copy.nhbHint,
        pattern_type: patternType,
        is_uncertain: track.stableLabel === 'uncertain',
      });
    }

    // Retain recently unseen tracks for up to 3 missed frames to survive brief occlusion
    for (let i = 0; i < tracks.length; i++) {
      if (matchedTrackIndices.has(i)) continue;
      const missed = tracks[i].missedFrames + 1;
      if (missed <= 3) {
        nextTracks.push({ ...tracks[i], missedFrames: missed });
      }
    }

    tracks = nextTracks;

    const counts = {
      ripe_count: 0,
      near_ripe_count: 0,
      unripe_count: 0,
      uncertain_count: 0,
      leaf_alert_count: 0,
    };

    for (const det of output) {
      if (det.label === 'ripe') counts.ripe_count++;
      else if (det.label === 'near_ripe') counts.near_ripe_count++;
      else if (det.label === 'unripe') counts.unripe_count++;
      else if (det.label === 'uncertain') counts.uncertain_count++;
      else if (
        det.label === 'spot_or_blight_leaf' ||
        det.label === 'yellowing_or_viral_leaf'
      ) {
        counts.leaf_alert_count++;
      }
    }

    const summary: SceneSummary = {
      ...counts,
      primary_voice_cue: formatSummaryVoiceCue(language, counts, marketGoal),
    };

    return { detections: output, summary };
  }

  return { processFrame, reset };
}
