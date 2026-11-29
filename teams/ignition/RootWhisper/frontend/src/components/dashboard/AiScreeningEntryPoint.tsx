/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlantTelemetry } from '../../types';
import { Activity, ArrowRight, ShieldCheck, AlertTriangle, HelpCircle, CheckCircle2 } from 'lucide-react';

interface AiScreeningEntryPointProps {
  plants: PlantTelemetry[];
  onNavigateToScreening: () => void;
}

export const AiScreeningEntryPoint: React.FC<AiScreeningEntryPointProps> = ({
  plants,
  onNavigateToScreening,
}) => {
  // Find any plant that has received telemetry and has a genuine screening result
  const activePlantWithData = plants.find((p) => p.hasReceivedData && p.stressLevel !== 'calibrating');
  const anyPlantConnected = plants.some((p) => p.hasReceivedData);

  return (
    <div className="bg-white rounded-xl border border-[#D4E7E1] p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9F0EA]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#D9F0EA] flex items-center justify-center text-[#123B36]">
            <Activity className="w-4 h-4 text-[#087E75]" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#123B36] tracking-tight">
              AI Plant Screening Summary
            </h2>
            <p className="text-xs text-[#78847C]">
              Machine-learning assessment of foliar thermal response and environmental conditions
            </p>
          </div>
        </div>

        <button
          onClick={onNavigateToScreening}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#123B36] hover:bg-[#087E75] transition-colors cursor-pointer shrink-0 shadow-xs"
        >
          <span>Open AI Plant Screening</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="pt-4">
        {anyPlantConnected && activePlantWithData ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Status card */}
            <div className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] space-y-1">
              <span className="text-[10px] text-[#78847C] uppercase font-semibold block">
                Latest Screening Target
              </span>
              <p className="text-sm font-bold text-[#123B36]">
                {activePlantWithData.commonName}
                <span className="font-mono text-xs text-[#78847C] font-normal ml-1">
                  ({activePlantWithData.code})
                </span>
              </p>
              <div className="flex items-center gap-1.5 pt-1">
                {activePlantWithData.stressLevel === 'high_stress' || activePlantWithData.stressLevel === 'mild_stress' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold font-mono px-2 py-0.5 rounded bg-[#FFF2F0] text-[#C95D58] border border-[#C95D58]/30">
                    <AlertTriangle className="w-3 h-3" />
                    POSSIBLE WATER STRESS
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold font-mono px-2 py-0.5 rounded bg-[#D9F0EA] text-[#087E75] border border-[#55B6A3]/30">
                    <CheckCircle2 className="w-3 h-3" />
                    NORMAL
                  </span>
                )}
              </div>
            </div>

            {/* Scientific Finding */}
            <div className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] space-y-1">
              <span className="text-[10px] text-[#78847C] uppercase font-semibold block">
                Screening Assessment
              </span>
              <p className="text-xs text-[#26342D] leading-relaxed line-clamp-3">
                {activePlantWithData.aiBaseline?.summaryInsight || 'Model baseline active. No persistent thermal deviation observed.'}
              </p>
            </div>

            {/* Model Inputs Summary */}
            <div className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] space-y-1">
              <span className="text-[10px] text-[#78847C] uppercase font-semibold block">
                Model Telemetry Status
              </span>
              <div className="space-y-1 text-xs font-mono text-[#26342D]">
                <div className="flex justify-between">
                  <span className="text-[#78847C]">Expected Baseline:</span>
                  <span className="font-semibold">{activePlantWithData.aiBaseline?.expectedLeafTemp.toFixed(1)}°C</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78847C]">Observed Delta:</span>
                  <span className="font-semibold">
                    {activePlantWithData.aiBaseline?.temperatureResidual > 0 ? `+${activePlantWithData.aiBaseline.temperatureResidual.toFixed(1)}` : activePlantWithData.aiBaseline?.temperatureResidual.toFixed(1)}°C
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78847C]">Soil Moisture:</span>
                  <span className="font-semibold">{activePlantWithData.soilMoisture !== null ? `${activePlantWithData.soilMoisture.toFixed(1)}%` : '--'}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-lg bg-[#FAF9F3] border border-dashed border-[#D4E7E1] flex flex-col items-center justify-center text-center space-y-2">
            <div className="w-9 h-9 rounded-full bg-[#EDF7F4] flex items-center justify-center text-[#78847C]">
              <HelpCircle className="w-4 h-4 text-[#087E75]" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#123B36]">
                No screening result available yet.
              </p>
              <p className="text-xs text-[#78847C] mt-0.5 max-w-md">
                Collect sufficient plant-monitoring data to perform a screening. Connect your portable ESP32 node to stream sensor telemetry.
              </p>
            </div>
            <button
              onClick={onNavigateToScreening}
              className="mt-1 text-xs font-semibold text-[#087E75] hover:text-[#123B36] transition-colors cursor-pointer"
            >
              Learn how AI screening works →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
