/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlantTelemetry } from '../../types';
import { Flame, CloudRain, Sun, Droplets, Thermometer, Info } from 'lucide-react';

interface MlInputsExplanationCardProps {
  plant?: PlantTelemetry;
}

export const MlInputsExplanationCard: React.FC<MlInputsExplanationCardProps> = ({ plant }) => {
  const verifiedMlInputs = [
    {
      name: 'Ambient Temperature',
      symbol: 'T_ambient',
      unit: '°C',
      sensor: 'DHT11 Sensor',
      liveValue: plant?.ambientTemperature !== null && plant?.ambientTemperature !== undefined
        ? `${plant.ambientTemperature.toFixed(1)} °C`
        : '--',
      everydayMeaning: 'Measures the thermal heat in the surrounding air. Plants use ambient temperature to establish their environmental thermal equilibrium.',
      icon: Flame,
    },
    {
      name: 'Ambient Relative Humidity',
      symbol: 'RH',
      unit: '%',
      sensor: 'DHT11 Sensor',
      liveValue: plant?.relativeHumidity !== null && plant?.relativeHumidity !== undefined
        ? `${plant.relativeHumidity.toFixed(1)} %`
        : '--',
      everydayMeaning: 'Measures how saturated the surrounding air is with water vapor. High humidity slows down natural evaporation, while dry air increases water pull.',
      icon: CloudRain,
    },
    {
      name: 'Light Intensity',
      symbol: 'Illuminance',
      unit: 'lux',
      sensor: 'BH1750 Sensor',
      liveValue: plant?.lightIntensity !== null && plant?.lightIntensity !== undefined
        ? `${Math.round(plant.lightIntensity)} lux`
        : '--',
      everydayMeaning: 'Measures the illumination brightness. Informs the model whether it is active daytime (>50 lux) when plant pores (stomata) are naturally open.',
      icon: Sun,
    },
  ];

  const supportingMonitoringData = [
    {
      name: 'Soil Moisture',
      symbol: 'VWC %',
      unit: '%',
      sensor: 'Capacitive Soil Probe',
      role: 'Independent Corroborating Evidence',
      liveValue: plant?.soilMoisture !== null && plant?.soilMoisture !== undefined
        ? `${plant.soilMoisture.toFixed(1)} %`
        : '--',
      explanation: 'Intentionally NOT fed into the leaf temperature prediction model. Instead, it is evaluated independently in the decision logic to confirm if thermal warming is caused by substrate dryness.',
      icon: Droplets,
    },
    {
      name: 'Relative Leaf Thermal Response',
      symbol: 'NTC ADC',
      unit: 'counts',
      sensor: 'NTC Thermistor',
      role: 'Observed Foliar Signal',
      liveValue: plant?.thermalResponse?.currentAdc !== null && plant?.thermalResponse?.currentAdc !== undefined
        ? `${plant.thermalResponse.currentAdc} counts`
        : '--',
      explanation: 'Monitors directional foliar warming/cooling trends compared to the calibrated baseline (~620 counts). Compared against the model expected baseline to compute thermal residual.',
      icon: Thermometer,
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#D4E7E1] p-5 shadow-xs space-y-5">
      {/* Header */}
      <div className="pb-3 border-b border-[#D9F0EA] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#123B36] tracking-tight">
              Verified Machine Learning Inputs vs. Monitoring Data
            </h2>
            <span className="font-mono text-[10px] text-[#087E75] bg-[#D9F0EA] px-2 py-0.5 rounded font-semibold">
              Model Inputs Transparency
            </span>
          </div>
          <p className="text-xs text-[#78847C] mt-0.5">
            Only verified features actually ingested by the Random Forest baseline model are displayed below.
          </p>
        </div>
      </div>

      {/* Part 1: Verified Inputs to the Random Forest Model */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#123B36] uppercase tracking-wide">
          <span className="w-2 h-2 rounded-full bg-[#087E75]" />
          <span>1. Inputs Used by the ML Prediction Model (3 Verified Inputs)</span>
        </div>
        <p className="text-xs text-[#26342D]">
          The specimen-specific Random Forest model predicts expected well-watered leaf temperature using exclusively these three ambient environmental measurements:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {verifiedMlInputs.map((input, idx) => {
            const Icon = input.icon;
            return (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-[#F5FAF8] border border-[#D4E7E1] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-md bg-white border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
                        <Icon className="w-3.5 h-3.5 text-[#087E75]" />
                      </div>
                      <span className="text-xs font-bold text-[#123B36]">{input.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#78847C]">{input.unit}</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#087E75] block mb-1">
                    Sensor: {input.sensor} ({input.symbol})
                  </span>
                  <p className="text-[11px] text-[#78847C] leading-relaxed">
                    {input.everydayMeaning}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#D9F0EA] flex items-center justify-between text-xs font-mono">
                  <span className="text-[#78847C] text-[10px] uppercase font-sans font-medium">Live Stream:</span>
                  <span className="font-bold text-[#123B36] bg-white px-2 py-0.5 rounded border border-[#D4E7E1] shadow-2xs">
                    {input.liveValue}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Part 2: Supporting Monitoring Data */}
      <div className="space-y-3 pt-2 border-t border-[#D9F0EA]">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#123B36] uppercase tracking-wide">
          <span className="w-2 h-2 rounded-full bg-[#78847C]" />
          <span>2. Supporting Monitoring Measurements (Evaluated Independently)</span>
        </div>
        <p className="text-xs text-[#26342D]">
          These measurements are collected by the sensor node but are <strong>not</strong> inputs to the temperature prediction model. They serve as separate physiological observations:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {supportingMonitoringData.map((data, idx) => {
            const Icon = data.icon;
            return (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-[#FAF9F3] border border-[#D4E7E1] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-md bg-white border border-[#D4E7E1] flex items-center justify-center text-[#123B36]">
                        <Icon className="w-3.5 h-3.5 text-[#123B36]" />
                      </div>
                      <span className="text-xs font-bold text-[#123B36]">{data.name}</span>
                    </div>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-white text-[#78847C] border border-[#D4E7E1]">
                      {data.role}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[#78847C] block mb-1">
                    Sensor: {data.sensor} ({data.unit})
                  </span>
                  <p className="text-[11px] text-[#78847C] leading-relaxed">
                    {data.explanation}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#D9F0EA] flex items-center justify-between text-xs font-mono">
                  <span className="text-[#78847C] text-[10px] uppercase font-sans font-medium">Live Reading:</span>
                  <span className="font-bold text-[#123B36] bg-white px-2 py-0.5 rounded border border-[#D4E7E1] shadow-2xs">
                    {data.liveValue}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scientific Integrity Note */}
      <div className="p-3.5 rounded-lg bg-[#EDF7F4] border border-[#55B6A3]/30 flex items-start gap-2.5 text-xs text-[#26342D]">
        <Info className="w-4 h-4 text-[#087E75] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Why is soil moisture decoupled from the ML model?</strong> If the model were given soil moisture as an input, it would learn that dry soil correlates with higher leaf temperature. It would then predict high leaf temperatures during dry periods, producing a residual near zero and hiding physiological water stress. Keeping soil moisture independent prevents circular reasoning.
        </p>
      </div>
    </div>
  );
};
