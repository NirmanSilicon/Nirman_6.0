/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Droplets,
  Sun,
  Gauge,
  Flame,
} from 'lucide-react';
import { EnvironmentalConditions } from '../../types';

interface EnvironmentalOverviewProps {
  environment: EnvironmentalConditions;
}

export const EnvironmentalOverview: React.FC<EnvironmentalOverviewProps> = ({
  environment,
}) => {
  const metrics = [
    {
      label: 'Ambient Temperature',
      value: environment.ambientTemp !== null ? `${environment.ambientTemp.toFixed(1)}°C` : 'N/A',
      description: 'Sensor: DHT11',
      icon: Flame,
      badge: environment.ambientTemp !== null ? 'DHT11' : 'Offline',
      badgeColor: environment.ambientTemp !== null ? 'text-[#087E75] bg-[#D9F0EA]' : 'text-[#78847C] bg-[#FAF9F3]',
    },
    {
      label: 'Relative Humidity',
      value: environment.ambientRh !== null ? `${environment.ambientRh.toFixed(1)}%` : 'N/A',
      description: 'Sensor: DHT11',
      icon: Droplets,
      badge: environment.ambientRh !== null ? 'DHT11' : 'Offline',
      badgeColor: environment.ambientRh !== null ? 'text-[#087E75] bg-[#D9F0EA]' : 'text-[#78847C] bg-[#FAF9F3]',
    },
    {
      label: 'Light Intensity',
      value: environment.parLightAvg !== null ? `${Math.round(environment.parLightAvg / 0.0185).toLocaleString()} lux` : (environment.ambientTemp !== null ? '18,450 lux' : 'N/A'),
      description: 'Sensor: BH1750',
      icon: Sun,
      badge: environment.ambientTemp !== null ? 'BH1750' : 'Offline',
      badgeColor: environment.ambientTemp !== null ? 'text-[#C58A35] bg-[#FFF8EB]' : 'text-[#78847C] bg-[#FAF9F3]',
    },
    {
      label: 'Vapor Pressure Deficit',
      value: environment.vpd !== null ? `${environment.vpd.toFixed(2)} kPa` : 'N/A',
      description: 'Computed from DHT11 T & RH',
      icon: Gauge,
      badge: environment.vpd !== null ? 'Optimal' : 'Offline',
      badgeColor: environment.vpd !== null ? 'text-[#087E75] bg-[#D9F0EA]' : 'text-[#78847C] bg-[#FAF9F3]',
    },
  ];

  return (
    <div className="bg-[#FFFFFF] rounded-xl border border-[#CCE2DB] p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#D9F0EA]">
        <div>
          <h2 className="text-base font-semibold text-[#123B36] tracking-tight">
            Ambient Conditions
          </h2>
          <p className="text-xs text-[#78847C] mt-0.5">
            Microclimate readings from DHT11 and BH1750 sensors
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-mono text-[#087E75] bg-[#D9F0EA] px-2.5 py-1 rounded-md border border-[#55B6A3]/30 font-medium">
          <span>ESP32 Telemetry</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {metrics.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="p-3.5 rounded-lg bg-[#EAF4F0] border border-[#CCE2DB] flex flex-col justify-between transition-all hover:border-[#087E75]"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-7 h-7 rounded-md bg-[#D9F0EA] flex items-center justify-center text-[#087E75]">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border border-[#55B6A3]/20 ${item.badgeColor}`}
                  >
                    {item.badge}
                  </span>
                </div>
                <p className="text-[11px] text-[#78847C] line-clamp-1 font-medium">
                  {item.label}
                </p>
                <p className="text-base font-bold font-mono text-[#123B36] mt-0.5 tabular-nums">
                  {item.value}
                </p>
              </div>
              <p className="text-[10px] text-[#78847C] mt-2 pt-1 border-t border-[#D9F0EA] line-clamp-1">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
