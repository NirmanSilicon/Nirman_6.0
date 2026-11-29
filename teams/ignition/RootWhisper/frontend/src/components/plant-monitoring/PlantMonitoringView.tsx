/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { PlantTelemetry, EnvironmentalConditions } from '../../types';
import { PlantSelector } from './PlantSelector';
import { DeviceAssignmentDropdown } from './DeviceAssignmentDropdown';
import { PlantProfileHeader } from './PlantProfileHeader';
import { SensorCardsGrid } from './SensorCardsGrid';
import { AiBaselinePanel } from './AiBaselinePanel';
import { HistoricalCharts } from './HistoricalCharts';
import { ArrowLeft, RefreshCw, Activity, Droplets } from 'lucide-react';

interface PlantMonitoringViewProps {
  plants: PlantTelemetry[];
  selectedPlantId: string;
  onSelectPlant: (plantId: string) => void;
  environment: EnvironmentalConditions;
  onBackToDashboard: () => void;
  onTriggerScreening: (plantId: string) => Promise<void>;
  onTriggerIrrigation: (plantId: string) => Promise<void>;
  onRefresh?: () => Promise<void> | void;
  isHardwareOnline?: boolean;
}

export const PlantMonitoringView: React.FC<PlantMonitoringViewProps> = ({
  plants,
  selectedPlantId,
  onSelectPlant,
  environment,
  onBackToDashboard,
  onTriggerScreening,
  onTriggerIrrigation,
  onRefresh,
  isHardwareOnline,
}) => {
  const [isScreening, setIsScreening] = useState(false);
  const [isIrrigating, setIsIrrigating] = useState(false);

  const selectedPlant = plants.find((p) => p.id === selectedPlantId) || plants[0];
  const assignedPlant = plants.find((p) => p.nodeId === 'ESP32_PORTABLE_01') || plants.find((p) => p.code === 'TULSI_01') || plants[0];
  const assignedCode = assignedPlant?.code || 'TULSI_01';

  const dataState: 'normal' | 'stale' | 'invalid' | 'offline' = !selectedPlant.hasReceivedData
    ? 'offline'
    : selectedPlant.isStale
    ? 'stale'
    : 'normal';

  const handleAssignmentSuccess = async (newPlantCode: string) => {
    const targetPlant = plants.find(
      (p) => p.code?.toUpperCase() === newPlantCode.toUpperCase() || p.id?.toUpperCase() === newPlantCode.toUpperCase()
    );
    if (targetPlant) {
      onSelectPlant(targetPlant.id);
    }
    if (onRefresh) {
      await onRefresh();
    }
  };

  const handleScreening = async () => {
    setIsScreening(true);
    try {
      await onTriggerScreening(selectedPlant.id);
    } finally {
      setIsScreening(false);
    }
  };

  const handleIrrigation = async () => {
    setIsIrrigating(true);
    try {
      await onTriggerIrrigation(selectedPlant.id);
    } finally {
      setIsIrrigating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#D9F0EA]">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToDashboard}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4E7E1] bg-white text-xs font-medium text-[#26342D] hover:text-[#123B36] hover:bg-[#F5FAF8] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard Overview</span>
          </button>
          <span className="text-xs text-[#78847C] font-mono">
            Species Telemetry Deep-Dive
          </span>
        </div>

        {/* Quick Action Simulation Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleScreening}
            disabled={isScreening}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-[#123B36] bg-white border border-[#D4E7E1] hover:border-[#55B6A3] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Activity className="w-3.5 h-3.5 text-[#087E75]" />
            <span>{isScreening ? 'Screening...' : 'Scan Physiological State'}</span>
          </button>

          <button
            onClick={handleIrrigation}
            disabled={isIrrigating}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold text-white bg-[#123B36] hover:bg-[#087E75] transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>{isIrrigating ? 'Pulsing...' : 'Pulse Micro-Irrigation'}</span>
          </button>
        </div>
      </div>

      {/* 0. ESP32 Physical Device Dynamic Assignment Dropdown */}
      <DeviceAssignmentDropdown
        currentAssignedCode={assignedCode}
        plants={plants}
        isHardwareOnline={isHardwareOnline ?? plants.some((p) => p.nodeId === 'ESP32_PORTABLE_01' && p.nodeStatus === 'online')}
        onAssignmentSuccess={handleAssignmentSuccess}
      />

      {/* 1. Plant Selector */}
      <PlantSelector
        plants={plants}
        selectedPlantId={selectedPlant.id}
        onSelectPlant={onSelectPlant}
      />

      {/* 2. Plant Profile Header with botanical plate & baseline status */}
      <PlantProfileHeader
        plant={selectedPlant}
        dataState={dataState}
      />

      {/* 3. Sensor Monitoring: 5 Elegant Sensor Cards */}
      <SensorCardsGrid
        plant={selectedPlant}
        dataState={dataState}
      />

      {/* 4. AI Baseline Information */}
      <AiBaselinePanel
        plant={selectedPlant}
      />

      {/* 5. Historical Trends: 1h, 24h, 7d, 30d */}
      <HistoricalCharts
        plantId={selectedPlant.id}
      />
    </div>
  );
};
