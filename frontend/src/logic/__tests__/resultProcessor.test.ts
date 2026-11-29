import { describe, expect, it } from 'vitest';
import type { DetectionBox } from '../../types/detection';
import { computeIoU, createResultProcessor } from '../resultProcessor';

function makeBox(
  overrides: Partial<DetectionBox> & Pick<DetectionBox, 'label' | 'bbox_norm'>
): DetectionBox {
  return {
    id: overrides.id ?? 'raw-1',
    category: overrides.category ?? 'tomato',
    label: overrides.label,
    display_label: overrides.display_label ?? overrides.label.toUpperCase(),
    action_text: overrides.action_text ?? 'action',
    nhb_stage_hint: overrides.nhb_stage_hint ?? null,
    pattern_type: overrides.pattern_type ?? 'criss_cross_grid',
    confidence: overrides.confidence ?? 0.9,
    is_uncertain: overrides.is_uncertain ?? false,
    bbox_norm: overrides.bbox_norm,
  };
}

describe('computeIoU', () => {
  it('computes exact intersection over union for overlapping and disjoint boxes', () => {
    expect(computeIoU([0, 0, 0.5, 0.5], [0, 0, 0.5, 0.5])).toBeCloseTo(1, 5);
    expect(computeIoU([0, 0, 0.2, 0.2], [0.5, 0.5, 0.8, 0.8])).toBe(0);
  });
});

describe('createResultProcessor', () => {
  it('drops detections below 0.30 and converts 0.30-0.55 to uncertain PLEASE INSPECT', () => {
    const processor = createResultProcessor();
    const res = processor.processFrame(
      [
        makeBox({ id: 'drop', label: 'ripe', confidence: 0.28, bbox_norm: [0.1, 0.1, 0.2, 0.2] }),
        makeBox({ id: 'mid', label: 'ripe', confidence: 0.44, bbox_norm: [0.4, 0.4, 0.6, 0.6] }),
      ],
      { language: 'en-IN', marketGoal: 'local_mandi', scanMode: 'both' }
    );

    expect(res.detections).toHaveLength(1);
    expect(res.detections[0].label).toBe('uncertain');
    expect(res.detections[0].pattern_type).toBe('dashed_question');
    expect(res.detections[0].is_uncertain).toBe(true);
    expect(res.detections[0].display_label).toBe('PLEASE INSPECT');
    expect(res.summary.uncertain_count).toBe(1);
  });

  it('prevents single-frame label flicker using 3-frame IoU >= 0.40 majority voting', () => {
    const processor = createResultProcessor();
    const opts = { language: 'en-IN' as const, marketGoal: 'local_mandi' as const, scanMode: 'both' as const };

    // Frame 1: ripe
    const f1 = processor.processFrame(
      [makeBox({ id: 'a1', label: 'ripe', bbox_norm: [0.2, 0.2, 0.5, 0.5] })],
      opts
    );
    const stableId = f1.detections[0].id;
    expect(f1.detections[0].label).toBe('ripe');

    // Frame 2: sudden 1-frame flicker to near_ripe (only 1 of 2 frames, tie favors previous stable label)
    const f2 = processor.processFrame(
      [makeBox({ id: 'a2', label: 'near_ripe', bbox_norm: [0.21, 0.21, 0.51, 0.51] })],
      opts
    );
    expect(f2.detections[0].id).toBe(stableId);
    expect(f2.detections[0].label).toBe('ripe');

    // Frame 3: back to ripe -> stays ripe
    const f3 = processor.processFrame(
      [makeBox({ id: 'a3', label: 'ripe', bbox_norm: [0.2, 0.2, 0.5, 0.5] })],
      opts
    );
    expect(f3.detections[0].label).toBe('ripe');

    // Frame 4 & 5: sustained near_ripe -> switches on 2-of-3 majority
    processor.processFrame(
      [makeBox({ id: 'a4', label: 'near_ripe', bbox_norm: [0.2, 0.2, 0.5, 0.5] })],
      opts
    );
    const f5 = processor.processFrame(
      [makeBox({ id: 'a5', label: 'near_ripe', bbox_norm: [0.2, 0.2, 0.5, 0.5] })],
      opts
    );
    expect(f5.detections[0].label).toBe('near_ripe');
  });

  it('filters by scanMode and remaps near_ripe for long_distance NHB marketGoal', () => {
    const processor = createResultProcessor();
    const res = processor.processFrame(
      [
        makeBox({ id: 't1', category: 'tomato', label: 'near_ripe', bbox_norm: [0.1, 0.1, 0.3, 0.3] }),
        makeBox({ id: 'l1', category: 'leaf', label: 'spot_or_blight_leaf', bbox_norm: [0.5, 0.5, 0.8, 0.8] }),
      ],
      { language: 'en-IN', marketGoal: 'long_distance', scanMode: 'tomato' }
    );

    expect(res.detections).toHaveLength(1);
    expect(res.detections[0].label).toBe('near_ripe');
    expect(res.detections[0].action_text.toLowerCase()).toContain('ship');
    expect(res.summary.primary_voice_cue.toLowerCase()).toContain('ship');
  });

  it('prevents track ID collisions when backend repeats per-frame IDs and clamps invalid bboxes', () => {
    const processor = createResultProcessor();
    const opts = { language: 'en-IN' as const, marketGoal: 'local_mandi' as const, scanMode: 'both' as const };

    // Frame 1: two tomatoes with volatile backend IDs "0" and "1"
    const f1 = processor.processFrame(
      [
        makeBox({ id: '0', label: 'ripe', bbox_norm: [0.05, 0.05, 0.25, 0.25] }),
        makeBox({ id: '1', label: 'unripe', bbox_norm: [0.6, 0.6, 0.9, 0.9] }),
      ],
      opts
    );
    const idA = f1.detections[0].id;
    const idB = f1.detections[1].id;
    expect(idA).not.toBe(idB);

    // Frame 2: first tomato briefly occluded, second tomato shifts to index "0", plus degenerate box
    const f2 = processor.processFrame(
      [
        makeBox({ id: '0', label: 'unripe', bbox_norm: [0.6, 0.6, 1.05, 0.9] }),
        makeBox({ id: 'bad', label: 'ripe', bbox_norm: [0.5, 0.5, 0.4, 0.4] }),
      ],
      opts
    );
    expect(f2.detections).toHaveLength(1);
    expect(f2.detections[0].id).toBe(idB);
    expect(f2.detections[0].bbox_norm[2]).toBe(1);

    // Frame 3: brand-new tomato at [0.3, 0.3, 0.5, 0.5] with backend id "0" must NOT collide with idA
    const f3 = processor.processFrame(
      [makeBox({ id: '0', label: 'near_ripe', bbox_norm: [0.3, 0.3, 0.5, 0.5] })],
      opts
    );
    expect(f3.detections[0].id).not.toBe(idA);
    expect(f3.detections[0].id).not.toBe(idB);
  });
});
