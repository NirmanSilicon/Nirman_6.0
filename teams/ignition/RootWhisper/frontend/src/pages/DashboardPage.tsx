/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HeaderBanner } from '../components/dashboard/HeaderBanner';
import { PlatformPurposeCard } from '../components/dashboard/PlatformPurposeCard';
import { KpiOverview } from '../components/dashboard/KpiOverview';
import { AiScreeningEntryPoint } from '../components/dashboard/AiScreeningEntryPoint';
import { PlantCardGrid } from '../components/dashboard/PlantCardGrid';
import { EnvironmentalOverview } from '../components/dashboard/EnvironmentalOverview';
import { RecentActivity } from '../components/dashboard/RecentActivity';
import {
  PlantTelemetry,
  EnvironmentalConditions,
  KpiSummary,
  ESP32Node,
  ActivityEvent,
  TimeSeriesReading,
} from '../types';

interface DashboardPageProps {
  plants: PlantTelemetry[];
  environment: EnvironmentalConditions;
  kpis: KpiSummary;
  nodes: ESP32Node[];
  activityLogs: ActivityEvent[];
  timeSeries: TimeSeriesReading[];
  onViewDetails: (plant: PlantTelemetry) => void;
  onNavigateTab: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  plants,
  environment,
  kpis,
  nodes,
  activityLogs,
  onViewDetails,
  onNavigateTab,
}) => {
  const stressCount = plants.filter(
    (p) => p.stressLevel === 'mild_stress' || p.stressLevel === 'high_stress'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section id="dashboard">
        <HeaderBanner
          activeScreenings={kpis.activeScreenings}
          stressAlertCount={stressCount}
        />
      </section>

      {/* Platform Purpose Explanation */}
      <section>
        <PlatformPurposeCard onLearnMore={() => onNavigateTab('ai-screening')} />
      </section>

      {/* KPI Cards */}
      <section>
        <KpiOverview
          kpis={kpis}
          onFilterNodes={() => onNavigateTab('sensor-diagnostics')}
          onViewScreenings={() => onNavigateTab('ai-screening')}
        />
      </section>

      {/* AI Screening Discovery Entry Point */}
      <section>
        <AiScreeningEntryPoint
          plants={plants}
          onNavigateToScreening={() => onNavigateTab('ai-screening')}
        />
      </section>

      {/* Monitored Plant Profiles */}
      <section id="plants">
        <PlantCardGrid
          plants={plants}
          onViewDetails={onViewDetails}
        />
      </section>

      {/* Ambient Conditions (DHT11 & BH1750) */}
      <section>
        <EnvironmentalOverview environment={environment} />
      </section>

      {/* Recent Activity Log */}
      <section id="activity">
        <RecentActivity events={activityLogs} />
      </section>
    </div>
  );
};
