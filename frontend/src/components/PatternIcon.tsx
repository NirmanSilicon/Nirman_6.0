import type { PatternType } from '../types/detection';

interface PatternIconProps {
  pattern: PatternType;
  size?: number;
  className?: string;
}

/**
 * Crisp geometric SVG medallion representing each crop/leaf state
 * without relying on colour perception:
 * - criss_cross_grid: Ripe tomatoes
 * - slanting_lines: Near ripe tomatoes
 * - polka_dots: Unripe tomatoes
 */
export function PatternIcon({ pattern, size = 24, className = '' }: PatternIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      data-pattern={pattern}
      className={`shrink-0 ${className}`.trim()}
    >
      {pattern === 'criss_cross_grid' && (
        <g stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
          <rect x="2" y="2" width="20" height="20" rx="5" strokeWidth="2" />
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="12" y1="4" x2="20" y2="12" />
          <line x1="4" y1="12" x2="12" y2="20" />
          <line x1="12" y1="4" x2="4" y2="12" />
          <line x1="20" y1="12" x2="12" y2="20" />
        </g>
      )}

      {pattern === 'slanting_lines' && (
        <g stroke="currentColor" strokeLinecap="round">
          <rect x="2" y="2" width="20" height="20" rx="5" strokeWidth="2" />
          <line x1="5" y1="13" x2="13" y2="5" strokeWidth="2.3" />
          <line x1="6" y1="18" x2="18" y2="6" strokeWidth="2.3" />
          <line x1="11" y1="19" x2="19" y2="11" strokeWidth="2.3" />
        </g>
      )}

      {pattern === 'polka_dots' && (
        <g>
          <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="2" />
          <circle cx="8" cy="8" r="2.1" fill="currentColor" />
          <circle cx="16" cy="8" r="2.1" fill="currentColor" />
          <circle cx="12" cy="12" r="2.1" fill="currentColor" />
          <circle cx="8" cy="16" r="2.1" fill="currentColor" />
          <circle cx="16" cy="16" r="2.1" fill="currentColor" />
        </g>
      )}

      {pattern === 'dashed_warning_triangle' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M12 3.5L21 19.5H3L12 3.5Z"
            strokeWidth="2.2"
            strokeDasharray="3.5 2.5"
          />
          <line x1="12" y1="9.5" x2="12" y2="14" strokeWidth="2.4" />
          <circle cx="12" cy="17" r="1.2" fill="currentColor" stroke="none" />
        </g>
      )}

      {pattern === 'solid_healthy_ring' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="6.5" strokeWidth="1.5" />
          <path d="M9 12.2L11.2 14.4L15.4 9.8" strokeWidth="2.2" />
        </g>
      )}

      {pattern === 'dashed_question' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <rect
            x="2.5"
            y="2.5"
            width="19"
            height="19"
            rx="5"
            strokeWidth="2.2"
            strokeDasharray="4 3"
          />
          <path
            d="M9.6 9.2a2.5 2.5 0 1 1 3.7 2.2c-.8.45-1.3.95-1.3 1.8v.4"
            strokeWidth="2.2"
          />
          <circle cx="12" cy="17.2" r="1.2" fill="currentColor" stroke="none" />
        </g>
      )}
    </svg>
  );
}
