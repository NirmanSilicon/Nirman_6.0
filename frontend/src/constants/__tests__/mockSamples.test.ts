import { describe, expect, it } from 'vitest';
import { DEMO_SAMPLES } from '../mockSamples';

const FORBIDDEN_COLOR_WORDS = /\b(red|green|yellow|yellowing|pink|vermilion|orange|blue|amber)\b/i;

describe('DEMO_SAMPLES', () => {
  it('provides floorBatch and cluster samples with canonical pattern mappings and normalized bboxes', () => {
    expect(DEMO_SAMPLES.length).toBeGreaterThanOrEqual(4);
    expect(DEMO_SAMPLES[0].id).toBe('floorBatch');

    const floorFrame = DEMO_SAMPLES[0].frames[0];
    expect(floorFrame.summary.ripe_count).toBe(5);
    expect(floorFrame.summary.near_ripe_count).toBe(4);
    expect(floorFrame.summary.unripe_count).toBe(3);

    let sawLowConfidenceDrop = false;
    let sawUncertainTier = false;
    let sawLightingWarning = false;
    let sawLeafAlert = false;

    for (const sample of DEMO_SAMPLES) {
      expect(sample.imageUrl).toMatch(/^\/samples\//);
      expect(sample.frames.length).toBeGreaterThanOrEqual(1);

      for (const frame of sample.frames) {
        if (frame.lighting_warning) sawLightingWarning = true;
        expect(FORBIDDEN_COLOR_WORDS.test(frame.summary.primary_voice_cue)).toBe(false);

        for (const det of frame.detections) {
          const [x1, y1, x2, y2] = det.bbox_norm;
          expect(x1).toBeGreaterThanOrEqual(0);
          expect(y1).toBeGreaterThanOrEqual(0);
          expect(x2).toBeLessThanOrEqual(1);
          expect(y2).toBeLessThanOrEqual(1);
          expect(x2).toBeGreaterThan(x1);
          expect(y2).toBeGreaterThan(y1);

          if (det.label === 'ripe') expect(det.pattern_type).toBe('criss_cross_grid');
          if (det.label === 'near_ripe') expect(det.pattern_type).toBe('slanting_lines');
          if (det.label === 'unripe') expect(det.pattern_type).toBe('polka_dots');

          expect(FORBIDDEN_COLOR_WORDS.test(det.display_label)).toBe(false);
          expect(FORBIDDEN_COLOR_WORDS.test(det.action_text)).toBe(false);

          if (det.confidence < 0.30) sawLowConfidenceDrop = true;
          if (det.confidence >= 0.30 && det.confidence < 0.55) sawUncertainTier = true;
          if (det.label === 'spot_or_blight_leaf' || det.label === 'yellowing_or_viral_leaf') {
            sawLeafAlert = true;
          }
        }
      }
    }

    expect(sawLowConfidenceDrop).toBe(true);
    expect(sawUncertainTier).toBe(true);
    expect(sawLightingWarning).toBe(true);
    expect(sawLeafAlert).toBe(true);
  });
});
