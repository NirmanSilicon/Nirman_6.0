/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnalyticsView } from '../components/analytics/AnalyticsView';
import { PlantTelemetry } from '../types';

interface AnalyticsPageProps {
  plants?: PlantTelemetry[];
  onBackToDashboard: () => void;
  onExportData: () => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = (props) => {
  return <AnalyticsView {...props} />;
};
