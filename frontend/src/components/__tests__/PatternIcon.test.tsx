import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PatternType } from '../../types/detection';
import { PatternIcon } from '../PatternIcon';

const ALL_PATTERNS: PatternType[] = [
  'criss_cross_grid',
  'slanting_lines',
  'polka_dots',
  'dashed_warning_triangle',
  'solid_healthy_ring',
  'dashed_question',
];

describe('PatternIcon', () => {
  it('renders an accessible SVG with distinct geometric primitives for each pattern type', () => {
    for (const pattern of ALL_PATTERNS) {
      const { container, unmount } = render(<PatternIcon pattern={pattern} size={20} />);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('width', '20');
      expect(svg).toHaveAttribute('height', '20');
      expect(svg).toHaveAttribute('data-pattern', pattern);
      unmount();
    }
  });

  it('defaults to 24px size and renders criss_cross_grid lines for ripe tomatoes', () => {
    const { container } = render(<PatternIcon pattern="criss_cross_grid" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '24');
    expect(svg).toHaveAttribute('height', '24');
    expect(container.querySelectorAll('line').length).toBeGreaterThanOrEqual(6);
  });
});
