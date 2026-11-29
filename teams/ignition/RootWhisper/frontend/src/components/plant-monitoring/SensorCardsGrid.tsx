/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlantTelemetry } from '../../types';
import { SensorCard } from './SensorCard';
import { Droplet, Thermometer, Flame, CloudRain, Sun } from 'lucide-react';

interface SensorCardsGridProps {
  plant: PlantTelemetry;
  dataState: 'normal' | 'stale' | 'invalid' | 'offline';
}

export const SensorCardsGrid: React.FC<SensorCardsGridProps> = ({
  plant,
  dataState,
}) => {
  const { sensors } = plant;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#123B36] tracking-tight">
            Live Edge Sensor Telemetry
          </h2>
          <p className="text-xs text-[#78847C]">
            Direct telemetry streams from node {plant.nodeId} via DHT11, BH1750, Capacitive probe, and NTC sensor
          </p>
        </div>
        <span className="font-mono text-xs text-[#087E75] bg-[#D9F0EA] px-2.5 py-0.5 rounded-md">
          4 Sensors (5 Channels) · Portable Node
        </span>
      </div>

      {/* 5 Compact Equal Sized Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* 1. Soil Moisture */}
        <SensorCard
          sensor={sensors.soilMoisture}
          icon={Droplet}
          simulatedState={dataState}
        />

        {/* 2. Leaf Temperature */}
        <SensorCard
          sensor={sensors.leafTemperature}
          icon={Thermometer}
          simulatedState={dataState}
        />

        {/* 3. Ambient Temperature */}
        <SensorCard
          sensor={sensors.ambientTemperature}
          icon={Flame}
          simulatedState={dataState}
        />

        {/* 4. Relative Humidity */}
        <SensorCard
          sensor={sensors.relativeHumidity}
          icon={CloudRain}
          simulatedState={dataState}
        />

        {/* 5. Light Intensity */}
        <SensorCard
          sensor={sensors.lightIntensity}
          icon={Sun}
          simulatedState={dataState}
        />
      </div>
    </div>
  );
};
