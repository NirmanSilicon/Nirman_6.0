/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlantTelemetry } from '../../types';
import { Droplet, Sun, Clock, Eye, AlertCircle, CheckCircle2 } from 'lucide-react';

interface ScreeningActionableStepsProps {
  plant: PlantTelemetry;
}

export const ScreeningActionableSteps: React.FC<ScreeningActionableStepsProps> = ({ plant }) => {
  const isStress = plant.stressLevel === 'mild_stress' || plant.stressLevel === 'high_stress';
  const hasData = Boolean(plant.hasReceivedData);

  return (
    <div className="bg-white rounded-xl border border-[#D4E7E1] p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#D9F0EA]">
        <div>
          <h3 className="text-base font-semibold text-[#123B36] tracking-tight">
            Recommended Next Steps for {plant.commonName}
          </h3>
          <p className="text-xs text-[#78847C] mt-0.5">
            Practical user actions based on current sensor observations and ML screening assessment.
          </p>
        </div>
        <span className="text-xs font-mono text-[#087E75] bg-[#D9F0EA] px-2.5 py-0.5 rounded-md font-semibold">
          Data-Driven Guidance
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Step 1: Review Soil Moisture */}
        <div className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-md bg-white border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
                <Droplet className="w-3.5 h-3.5 text-[#087E75]" />
              </div>
              <h4 className="text-xs font-bold text-[#123B36]">
                1. Check Soil Moisture
              </h4>
            </div>
            <p className="text-[11px] text-[#78847C] leading-relaxed">
              Review current substrate reading ({plant.soilMoisture !== null ? `${plant.soilMoisture.toFixed(1)}%` : 'No reading'}).
              Compare against provisional dry threshold ({plant.soilMoistureThreshold}%). Do not water solely on thermal cues if soil remains adequately moist.
            </p>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#D9F0EA] text-[10px] font-mono text-[#26342D]">
            Current VWC: {plant.soilMoisture !== null ? `${plant.soilMoisture.toFixed(1)}%` : 'Awaiting data'}
          </div>
        </div>

        {/* Step 2: Check Light & Environmental Shifts */}
        <div className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-md bg-white border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
                <Sun className="w-3.5 h-3.5 text-[#C58A35]" />
              </div>
              <h4 className="text-xs font-bold text-[#123B36]">
                2. Check Light Conditions
              </h4>
            </div>
            <p className="text-[11px] text-[#78847C] leading-relaxed">
              Verify whether sunlight or artificial lighting has shifted recently. Strong direct illumination can temporarily warm leaf surfaces without indicating root-zone moisture deficit.
            </p>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#D9F0EA] text-[10px] font-mono text-[#26342D]">
            Light Level: {plant.lightIntensity !== null ? `${plant.lightIntensity.toFixed(0)} lux` : 'Awaiting data'}
          </div>
        </div>

        {/* Step 3: Review Monitoring History */}
        <div className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-md bg-white border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
                <Clock className="w-3.5 h-3.5 text-[#123B36]" />
              </div>
              <h4 className="text-xs font-bold text-[#123B36]">
                3. Review Recent History
              </h4>
            </div>
            <p className="text-[11px] text-[#78847C] leading-relaxed">
              Examine recent trend lines on the Analytics page. Confirm whether thermal elevation is sustained across consecutive readings or is merely an isolated transient spike.
            </p>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#D9F0EA] text-[10px] font-mono text-[#26342D]">
            Telemetry Freshness: {plant.lastUpdated}
          </div>
        </div>

        {/* Step 4: Visual Plant Inspection */}
        <div className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-md bg-white border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
                <Eye className="w-3.5 h-3.5 text-[#087E75]" />
              </div>
              <h4 className="text-xs font-bold text-[#123B36]">
                4. Observe Physical Plant
              </h4>
            </div>
            <p className="text-[11px] text-[#78847C] leading-relaxed">
              Inspect foliage for visible cues: slight stem softening, loss of turgor, leaf curl, or drooping. Sensor-based screening detects early stomatal regulation before visible wilting occurs.
            </p>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#D9F0EA] text-[10px] font-mono text-[#26342D]">
            Lead Time: ~3-5h pre-wilting
          </div>
        </div>
      </div>

      {/* Scientific Caution */}
      <div className="p-3 rounded-lg bg-[#FAF9F3] border border-[#D4E7E1] text-[11px] text-[#78847C] flex items-start gap-2 leading-relaxed">
        <AlertCircle className="w-3.5 h-3.5 text-[#C58A35] shrink-0 mt-0.5" />
        <p>
          <strong>Scientific Notice:</strong> RootWhisper provides physiological screening, not a definitive botanical disease diagnosis. Do not automatically apply heavy watering on thermal signals alone if soil moisture is already high, as this could lead to root hypoxia or over-watering.
        </p>
      </div>
    </div>
  );
};
