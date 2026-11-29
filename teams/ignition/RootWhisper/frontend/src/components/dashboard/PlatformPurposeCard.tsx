/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sprout, Brain, ArrowRight } from 'lucide-react';

interface PlatformPurposeCardProps {
  onLearnMore?: () => void;
}

export const PlatformPurposeCard: React.FC<PlatformPurposeCardProps> = ({ onLearnMore }) => {
  return (
    <div className="bg-white rounded-xl border border-[#D4E7E1] p-5 shadow-xs">
      <div className="max-w-3xl mb-4">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#087E75] bg-[#D9F0EA] px-2 py-0.5 rounded">
          About RootWhisper
        </span>
        <h2 className="text-base sm:text-lg font-bold text-[#123B36] tracking-tight mt-1.5">
          RootWhisper helps you understand your plants&apos; growing conditions through sensor-based monitoring and machine-learning-assisted screening.
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Function 1: Plant Monitoring */}
        <div className="p-4 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-[#D9F0EA] flex items-center justify-center text-[#123B36]">
                <Sprout className="w-4 h-4 text-[#087E75]" />
              </div>
              <h3 className="text-xs font-bold text-[#123B36] uppercase tracking-wide">
                Plant Monitoring
              </h3>
            </div>
            <p className="text-xs text-[#26342D] leading-relaxed">
              Collects environmental and plant-related sensor measurements such as soil moisture, ambient temperature, humidity, light intensity, and relative thermal response.
            </p>
          </div>
          <div className="mt-3 pt-2 border-t border-[#D9F0EA] flex items-center justify-between text-[11px] text-[#78847C] font-mono">
            <span>Hardware: ESP32 Node</span>
            <span>4 Sensors · 5 Channels</span>
          </div>
        </div>

        {/* Function 2: ML-Assisted Screening */}
        <div className="p-4 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-[#EDF7F4] flex items-center justify-center text-[#123B36]">
                <Brain className="w-4 h-4 text-[#123B36]" />
              </div>
              <h3 className="text-xs font-bold text-[#123B36] uppercase tracking-wide">
                ML-Assisted Screening
              </h3>
            </div>
            <p className="text-xs text-[#26342D] leading-relaxed">
              Uses available monitoring data to identify patterns that may indicate potential water stress or unusual plant conditions.
            </p>
          </div>
          <div className="mt-3 pt-2 border-t border-[#D9F0EA] flex items-center justify-between text-[11px] text-[#78847C] font-mono">
            <span>Model: Random Forest Regressor</span>
            <span>Species Baseline Residuals</span>
          </div>
        </div>
      </div>
    </div>
  );
};
