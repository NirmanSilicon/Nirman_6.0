import { describe, expect, it } from 'vitest';
import { mapNormBoxToContainScreen, mapNormBoxToCoverScreen } from '../coordinateMapper';

describe('coordinateMapper', () => {
  it('maps normalized bounding boxes accurately with object-fit: cover horizontal crop', () => {
    const rect = mapNormBoxToCoverScreen([0.5, 0.5, 0.6, 0.6], 1280, 720, 390, 700);

    expect(rect.x).toBeCloseTo(195, 1);
    expect(rect.y).toBeCloseTo(350, 1);
    expect(rect.w).toBeCloseTo(124.44, 1);
    expect(rect.h).toBeCloseTo(70, 1);
  });

  it('maps normalized bounding boxes accurately with object-fit: contain letterboxing', () => {
    // 1024x1024 square image inside 400x300 landscape container -> rendered 300x300 centered with 50px X offset
    const rect = mapNormBoxToContainScreen([0, 0, 1, 1], 1024, 1024, 400, 300);

    expect(rect.x).toBeCloseTo(50, 1);
    expect(rect.y).toBeCloseTo(0, 1);
    expect(rect.w).toBeCloseTo(300, 1);
    expect(rect.h).toBeCloseTo(300, 1);
  });
});
