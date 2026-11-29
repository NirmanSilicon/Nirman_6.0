import { beforeEach, describe, expect, it } from 'vitest';
import { calculateBatchStats } from '../../logic/batchAnalytics';
import { useIshiStore } from '../useIshiStore';

describe('useIshiStore', () => {
  beforeEach(() => {
    useIshiStore.getState().resetSession();
  });

  it('initializes on scanner screen with camera inactive until user clicks Open Camera', () => {
    const state = useIshiStore.getState();
    expect(state.screen).toBe('scanner');
    expect(state.cameraActive).toBe(false);
    expect(state.scanMode).toBe('both');
    expect(state.language).toBe('en-IN');
    expect(state.marketGoal).toBe('local_mandi');
    expect(state.batchHistory).toEqual([]);
  });

  it('records floor batch scans and switches activeBatch cleanly', () => {
    const store = useIshiStore.getState();
    const stats = calculateBatchStats([
      {
        id: 'r1',
        category: 'tomato',
        label: 'ripe',
        display_label: 'RIPE',
        action_text: 'Pick Now',
        nhb_stage_hint: null,
        pattern_type: 'criss_cross_grid',
        confidence: 0.95,
        is_uncertain: false,
        bbox_norm: [0.1, 0.1, 0.3, 0.3],
      },
      {
        id: 'u1',
        category: 'tomato',
        label: 'unripe',
        display_label: 'UNRIPE',
        action_text: 'Leave to grow',
        nhb_stage_hint: null,
        pattern_type: 'polka_dots',
        confidence: 0.9,
        is_uncertain: false,
        bbox_norm: [0.4, 0.4, 0.6, 0.6],
      },
    ]);

    store.recordBatchScan({
      id: 'batch-1',
      timestampIso: '2026-11-29T02:15:00.000Z',
      source: 'demo',
      title: 'Floor Batch #1',
      imageUrl: '/samples/floor-harvest.jpg',
      imageWidth: 1024,
      imageHeight: 1024,
      detections: [
        {
          id: 'r1',
          category: 'tomato',
          label: 'ripe',
          display_label: 'RIPE',
          action_text: 'Pick Now',
          nhb_stage_hint: null,
          pattern_type: 'criss_cross_grid',
          confidence: 0.95,
          is_uncertain: false,
          bbox_norm: [0.1, 0.1, 0.3, 0.3],
        },
      ],
      stats,
      inferenceMs: 42,
    });

    const next = useIshiStore.getState();
    expect(next.activeBatch?.id).toBe('batch-1');
    expect(next.batchHistory).toHaveLength(1);
    expect(next.activeBatch?.stats.totalTomatoes).toBe(2);
    expect(next.activeBatch?.stats.ripePercent).toBe(50);

    store.selectBatchFromHistory('batch-1');
    expect(useIshiStore.getState().demoSandbox).toBe(true);
    expect(useIshiStore.getState().latestDetections).toHaveLength(1);

    store.clearBatchHistory();
    expect(useIshiStore.getState().batchHistory).toEqual([]);
    expect(useIshiStore.getState().activeBatch).toBeNull();
  });

  it('relocalizes existing detections and summary cue when language or marketGoal changes', () => {
    const store = useIshiStore.getState();
    store.pushFrameResult({
      detections: [
        {
          id: 't1',
          category: 'tomato',
          label: 'near_ripe',
          display_label: 'NEAR RIPE',
          action_text: 'Check Soon',
          nhb_stage_hint: null,
          pattern_type: 'slanting_lines',
          confidence: 0.88,
          is_uncertain: false,
          bbox_norm: [0.2, 0.2, 0.5, 0.5],
        },
      ],
      summary: {
        ripe_count: 0,
        near_ripe_count: 1,
        unripe_count: 0,
        uncertain_count: 0,
        leaf_alert_count: 0,
        primary_voice_cue: 'Slanting lines. 1 near ripe, check soon.',
      },
    });

    store.setMarketGoal('long_distance');
    let state = useIshiStore.getState();
    expect(state.latestDetections[0].action_text).toBe('Pick for Ship');
    expect(state.summary.primary_voice_cue.toLowerCase()).toContain('ship');

    store.setLanguage('hi-IN');
    state = useIshiStore.getState();
    expect(state.latestDetections[0].display_label).toContain('अधपका');
  });
});
