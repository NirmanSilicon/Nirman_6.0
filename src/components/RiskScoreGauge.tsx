import { useEffect, useRef } from 'react';
import * as d3 from 'd3';

export interface GaugeLabels {
  riskScoreLabel: string;
  lowRisk: string;
  moderateRisk: string;
  highRisk: string;
}

interface RiskScoreGaugeProps {
  score: number;
  labels: GaugeLabels;
}

interface RiskZone {
  start: number;
  end: number;
  trackColor: string;
  accentColor: string;
}

const RISK_ZONES: RiskZone[] = [
  { start: 0, end: 35, trackColor: '#D1FAE5', accentColor: '#16A34A' },
  { start: 35, end: 65, trackColor: '#FEF3C7', accentColor: '#D97706' },
  { start: 65, end: 100, trackColor: '#FEE2E2', accentColor: '#DC2626' },
];

const TICK_VALUES = [0, 35, 65, 100];

function getRiskVisuals(score: number, labels: GaugeLabels) {
  if (score >= 65) {
    return {
      color: '#DC2626',
      textClass: 'text-[#B91C1C]',
      tierLabel: labels.highRisk,
    };
  }
  if (score >= 36) {
    return {
      color: '#D97706',
      textClass: 'text-[#B45309]',
      tierLabel: labels.moderateRisk,
    };
  }
  return {
    color: '#16A34A',
    textClass: 'text-[#15803D]',
    tierLabel: labels.lowRisk,
  };
}

export function RiskScoreGauge({ score, labels }: RiskScoreGaugeProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const visuals = getRiskVisuals(clampedScore, labels);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const width = 320;
    const height = 154;
    const cx = width / 2;
    const cy = 136;
    const outerR = 100;
    const innerR = 78;

    const angleScale = d3
      .scaleLinear()
      .domain([0, 100])
      .range([-Math.PI / 2, Math.PI / 2]);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReducedMotion ? 0 : 650;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const root = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${cx}, ${cy})`);

    // 1. Background 3-zone track arcs
    const zoneArc = d3
      .arc<RiskZone>()
      .innerRadius(innerR)
      .outerRadius(outerR)
      .startAngle((d) => angleScale(d.start))
      .endAngle((d) => angleScale(d.end))
      .padAngle(0.02)
      .cornerRadius(4);

    root
      .selectAll('path.gauge-zone')
      .data(RISK_ZONES)
      .join('path')
      .attr('class', 'gauge-zone')
      .attr('d', (d) => zoneArc(d) ?? '')
      .attr('fill', (d) => d.trackColor)
      .attr('stroke', 'rgba(15, 37, 71, 0.08)')
      .attr('stroke-width', 1);

    // 2. Active filled value arc (animated from 0 to clampedScore)
    const valueArcGenerator = d3
      .arc<number>()
      .innerRadius(innerR)
      .outerRadius(outerR)
      .startAngle(-Math.PI / 2)
      .endAngle((val) => angleScale(val))
      .cornerRadius(4);

    const valuePath = root
      .append('path')
      .attr('fill', visuals.color)
      .attr('d', valueArcGenerator(0) ?? '');

    if (duration > 0) {
      valuePath
        .transition()
        .duration(duration)
        .ease(d3.easeCubicOut)
        .attrTween('d', () => {
          const interp = d3.interpolateNumber(0, clampedScore);
          return (t) => valueArcGenerator(interp(t)) ?? '';
        });
    } else {
      valuePath.attr('d', valueArcGenerator(clampedScore) ?? '');
    }

    // 3. Perimeter tick marks & monospace tabular labels (0, 35, 65, 100)
    const ticksGroup = root.append('g').attr('aria-hidden', 'true');

    for (const tickVal of TICK_VALUES) {
      const rad = angleScale(tickVal);
      const sinA = Math.sin(rad);
      const cosA = Math.cos(rad);

      ticksGroup
        .append('line')
        .attr('x1', sinA * (outerR + 4))
        .attr('y1', -cosA * (outerR + 4))
        .attr('x2', sinA * (outerR + 10))
        .attr('y2', -cosA * (outerR + 10))
        .attr('stroke', '#64748B')
        .attr('stroke-width', 1.5)
        .attr('stroke-linecap', 'round');

      ticksGroup
        .append('text')
        .attr('x', sinA * (outerR + 24))
        .attr('y', -cosA * (outerR + 22) + (tickVal === 0 || tickVal === 100 ? 3 : 2))
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', '#475569')
        .style('font-family', 'var(--font-mono)')
        .style('font-size', '11px')
        .style('font-weight', '600')
        .style('font-variant-numeric', 'tabular-nums')
        .text(String(tickVal));
    }

    // 4. Tapered needle pointer & pivot hub
    const needleGroup = root
      .append('g')
      .attr('transform', 'rotate(-90)');

    needleGroup
      .append('path')
      .attr('d', 'M -3.5 0 L -1.2 -70 Q 0 -74 1.2 -70 L 3.5 0 Z')
      .attr('fill', '#0F2547');

    const targetDeg = (angleScale(clampedScore) * 180) / Math.PI;
    if (duration > 0) {
      needleGroup
        .transition()
        .duration(duration)
        .ease(d3.easeCubicOut)
        .attrTween('transform', () => {
          const interp = d3.interpolateNumber(-90, targetDeg);
          return (t) => `rotate(${interp(t)})`;
        });
    } else {
      needleGroup.attr('transform', `rotate(${targetDeg})`);
    }

    // Center hub circle
    root
      .append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', 8)
      .attr('fill', '#0F2547');

    root
      .append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', 3.5)
      .attr('fill', '#FFFFFF');

    return () => {
      valuePath.interrupt();
      needleGroup.interrupt();
    };
  }, [clampedScore, visuals.color]);

  return (
    <div className="py-4 border-b border-slate-900/10">
      <div className="flex flex-col items-center">
        <p className="text-xs font-semibold text-slate-600 mb-1">
          {labels.riskScoreLabel}
        </p>

        <svg
          ref={svgRef}
          role="img"
          aria-label={`${labels.riskScoreLabel}: ${clampedScore} / 100 (${visuals.tierLabel})`}
          className="w-full max-w-[300px] h-auto block overflow-visible"
        />

        {/* Score & explicit risk level readout (no hue-only signaling) */}
        <div className="mt-1 flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1 text-center">
          <span
            className={`font-mono text-3xl font-bold tabular-nums leading-none ${visuals.textClass}`}
          >
            {clampedScore}
            <span className="text-base font-medium text-slate-500">/100</span>
          </span>
          <span className="text-slate-400" aria-hidden="true">
            ·
          </span>
          <span className={`text-sm font-semibold ${visuals.textClass}`}>
            {visuals.tierLabel}
          </span>
        </div>

        {/* Clean unboxed zone scale reference */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-slate-600 tabular-nums">
          <span className="text-[#15803D]">0–35 {labels.lowRisk}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="text-[#B45309]">36–64 {labels.moderateRisk}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="text-[#B91C1C]">65–100 {labels.highRisk}</span>
        </div>
      </div>
    </div>
  );
}
