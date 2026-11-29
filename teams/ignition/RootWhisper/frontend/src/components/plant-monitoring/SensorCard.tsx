/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Droplet,
  Thermometer,
  Flame,
  Sun,
  CloudRain,
  CheckCircle2,
  AlertTriangle,
  Clock,
  HelpCircle,
  LucideIcon,
} from 'lucide-react';
import { SensorMetricDetail, DataValidityState } from '../../types';

interface SensorCardProps {
  sensor: SensorMetricDetail;
  icon: LucideIcon;
  simulatedState: 'normal' | 'stale' | 'invalid' | 'offline';
  optimalNote?: string;
}

export const SensorCard: React.FC<SensorCardProps> = ({
  sensor,
  icon: Icon,
  simulatedState,
  optimalNote,
}) => {
  // Determine effective validity and display value based on simulatedState
  let effectiveValidity: DataValidityState = sensor.validity;
  let displayValue: string = sensor.value !== null ? `${sensor.value}` : '--';
  let validityLabel = 'Valid';
  let validityBadgeClass = 'bg-[#D9F0EA] text-[#087E75] border-[#55B6A3]/40';
  let lastUpdateText = sensor.lastUpdated;
  let statusNoteText = sensor.statusNote || optimalNote || sensor.nominalRangeText;

  if (simulatedState === 'offline') {
    if (sensor.value !== null && sensor.value !== undefined) {
      displayValue = `${sensor.value}`;
      effectiveValidity = 'valid';
      validityLabel = 'Valid';
      validityBadgeClass = 'bg-[#D9F0EA] text-[#087E75] border-[#55B6A3]/40';
      lastUpdateText = sensor.lastUpdated || 'Just now';
      statusNoteText = sensor.statusNote || 'Showing verified physical sensor telemetry.';
    } else {
      effectiveValidity = 'unavailable';
      displayValue = '--';
      validityLabel = 'Unavailable';
      validityBadgeClass = 'bg-[#F4F4F4] text-[#6B7280] border-[#D1D5DB]';
      lastUpdateText = sensor.lastUpdated || 'Awaiting telemetry';
      statusNoteText = sensor.statusNote || 'Station awaiting hardware deployment.';
    }
  } else if (simulatedState === 'invalid') {
    effectiveValidity = 'invalid';
    displayValue = sensor.name === 'Soil Moisture' ? '0xFF (NaN)' : 'Err: 0xFD';
    validityLabel = 'Invalid Data';
    validityBadgeClass = 'bg-[#FFF2F0] text-[#C95D58] border-[#C95D58]/40';
    lastUpdateText = sensor.lastUpdated || '12s ago (CRC Fail)';
    statusNoteText = 'ADC voltage out of calibrated range. Check probe contacts.';
  } else if (simulatedState === 'stale') {
    effectiveValidity = 'stale';
    validityLabel = 'Stale Reading';
    validityBadgeClass = 'bg-[#FFF8EB] text-[#C58A35] border-[#C58A35]/40';
    lastUpdateText = sensor.lastUpdated || '42m ago';
    statusNoteText = sensor.statusNote || 'No fresh packet received for >40 minutes.';
  } else {
    // Normal live state
    if (sensor.value !== null && sensor.value !== undefined) {
      displayValue = `${sensor.value}`;
      effectiveValidity = 'valid';
      validityLabel = 'Valid';
      validityBadgeClass = 'bg-[#D9F0EA] text-[#087E75] border-[#55B6A3]/40';
      lastUpdateText = sensor.lastUpdated || 'Just now';
    }
  }

  const isNtcThermal = sensor.name === 'Leaf Thermal Response' || sensor.unit === 'counts';
  const baselineReading = 620;
  const currentAdc = typeof sensor.value === 'number' ? sensor.value : null;
  const deltaCounts = currentAdc !== null ? currentAdc - baselineReading : null;
  const trend: 'WARMER ↑' | 'COOLER ↓' | 'STABLE' = deltaCounts === null
    ? 'STABLE'
    : deltaCounts < -15
    ? 'WARMER ↑'
    : deltaCounts > 15
    ? 'COOLER ↓'
    : 'STABLE';
  const deltaDescription = deltaCounts === null
    ? 'Awaiting telemetry'
    : deltaCounts < -15
    ? `ADC decreased by approximately ${Math.abs(deltaCounts)} counts from baseline.`
    : deltaCounts > 15
    ? `ADC increased by approximately ${deltaCounts} counts from baseline.`
    : 'ADC counts within baseline threshold.';

  if (isNtcThermal && effectiveValidity === 'valid') {
    statusNoteText = 'ADC values represent relative sensor response, not calibrated temperature.';
  }

  return (
    <div className="bg-[#FFFFFF] rounded-xl border border-[#D4E7E1] p-4 shadow-xs flex flex-col justify-between h-full min-h-[170px] transition-all hover:border-[#55B6A3]">
      {/* Top row: Sensor Name & Hardware Model */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#123B36] tracking-tight">
                {sensor.name}
              </h3>
              <p className="text-[10px] font-mono text-[#78847C]">
                {sensor.sensorModel}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            {isNtcThermal && (
              <span className="text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#FAF9F3] text-[#123B36] border border-[#D4E7E1]">
                NTC Sensor
              </span>
            )}
            {/* Validity Badge */}
            <span
              className={`text-[10px] font-medium font-mono px-2 py-0.5 rounded border ${validityBadgeClass}`}
            >
              {validityLabel}
            </span>
          </div>
        </div>

        {/* Metric Display */}
        {isNtcThermal ? (
          <div className="my-2.5 space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[10px] text-[#78847C] uppercase font-semibold block">
                  Current ADC
                </span>
                <span className="text-lg font-bold font-mono text-[#123B36] tracking-tight">
                  {currentAdc !== null ? currentAdc : '--'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#78847C] uppercase font-semibold block">
                  Baseline
                </span>
                <span className="text-lg font-bold font-mono text-[#78847C] tracking-tight">
                  {baselineReading}
                </span>
              </div>
            </div>

            <div className="pt-1.5 border-t border-[#D9F0EA] flex items-center justify-between">
              <span className="text-[10px] text-[#78847C] uppercase font-semibold">Trend:</span>
              <span
                className={`text-[11px] font-bold font-mono px-1.5 py-0.5 rounded ${
                  trend === 'WARMER ↑'
                    ? 'bg-[#FFF2F0] text-[#C95D58] border border-[#C95D58]/30'
                    : trend === 'COOLER ↓'
                    ? 'bg-[#EBF5FB] text-[#2980B9] border border-[#2980B9]/30'
                    : 'bg-[#D9F0EA] text-[#087E75] border border-[#55B6A3]/30'
                }`}
              >
                {trend}
              </span>
            </div>

            <p className="text-[10px] font-mono text-[#26342D] leading-tight">
              {deltaDescription}
            </p>
          </div>
        ) : (
          <div className="my-3">
            <div className="flex items-baseline gap-1.5">
              <span
                className={`text-2xl font-bold font-mono tracking-tight tabular-nums ${
                  effectiveValidity === 'invalid'
                    ? 'text-[#C95D58]'
                    : effectiveValidity === 'unavailable'
                    ? 'text-[#9CA3AF]'
                    : effectiveValidity === 'stale'
                    ? 'text-[#C58A35]'
                    : 'text-[#123B36]'
                }`}
              >
                {displayValue}
              </span>
              {effectiveValidity !== 'unavailable' && effectiveValidity !== 'invalid' && (
                <span className="text-sm font-semibold text-[#78847C] font-mono">
                  {sensor.unit}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#78847C] mt-0.5 line-clamp-1">
              Nominal: {sensor.nominalRangeText}
            </p>
          </div>
        )}
      </div>

      {/* Footer: Diagnostic Note & Last Update */}
      <div className="pt-2.5 border-t border-[#D9F0EA] text-[11px] space-y-1">
        <p className="text-[#26342D] text-[10px] leading-tight line-clamp-1">
          {statusNoteText}
        </p>
        <div className="flex items-center justify-between text-[#78847C] text-[10px] font-mono">
          <span>Target: {sensor.id}</span>
          <span className="flex items-center gap-1">
            <Clock className="w-2.5 h-2.5" />
            {lastUpdateText}
          </span>
        </div>
      </div>
    </div>
  );
};
