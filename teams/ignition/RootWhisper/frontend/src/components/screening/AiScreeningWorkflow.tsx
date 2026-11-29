/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Radio, Database, Cpu, Activity, ArrowRight } from 'lucide-react';

export const AiScreeningWorkflow: React.FC = () => {
  const steps = [
    {
      step: 1,
      title: 'Sensors',
      label: 'Edge Hardware',
      description: 'Physical probes on portable ESP32 node measure leaf thermal response, soil moisture, ambient temperature, humidity, and light.',
      icon: Radio,
    },
    {
      step: 2,
      title: 'Data Collection',
      label: 'Telemetry Stream',
      description: 'Sensor packets are ingested, timestamped, and checked for freshness and physical sanity.',
      icon: Database,
    },
    {
      step: 3,
      title: 'ML Analysis',
      label: 'Random Forest Model',
      description: 'The model predicts expected baseline leaf temperature from ambient temperature, humidity, and light, computing thermal residuals.',
      icon: Cpu,
    },
    {
      step: 4,
      title: 'Screening Result',
      label: 'Actionable Insights',
      description: 'Thermal residuals are evaluated for persistence and corroborated with soil moisture to identify potential water stress.',
      icon: Activity,
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#D4E7E1] p-5 shadow-xs space-y-4">
      {/* Purpose Question and Simple Explanation */}
      <div className="border-b border-[#D9F0EA] pb-3">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#087E75] bg-[#D9F0EA] px-2 py-0.5 rounded">
          Overview
        </span>
        <h2 className="text-base sm:text-lg font-bold text-[#123B36] tracking-tight mt-1.5">
          What does AI screening do?
        </h2>
        <p className="text-xs sm:text-sm text-[#26342D] mt-1 leading-relaxed max-w-3xl">
          RootWhisper uses machine learning to analyse supported plant-monitoring measurements and identify patterns that may indicate potential plant water stress or unusual conditions.
        </p>
      </div>

      {/* 4-Step Visual Workflow */}
      <div>
        <p className="text-xs font-semibold text-[#123B36] uppercase tracking-wider mb-3">
          How Data Moves: From Sensors to Screening Assessment
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between relative"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-md bg-white border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
                        <Icon className="w-3.5 h-3.5 text-[#087E75]" />
                      </div>
                      <span className="font-mono text-xs font-bold text-[#123B36]">
                        {item.step}. {item.title}
                      </span>
                    </div>
                    {idx < steps.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-[#78847C] hidden lg:block" />
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-[#087E75] block mb-1">
                    {item.label}
                  </span>
                  <p className="text-[11px] text-[#78847C] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
