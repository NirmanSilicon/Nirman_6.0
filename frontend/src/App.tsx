import React from 'react';
import { useMechGuardStore } from './store/useMechGuardStore';
import { useWebSocket } from './hooks/useWebSocket';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { LiveOperations } from './components/live-ops/LiveOperations';
import { MachineHealth } from './components/machine/MachineHealth';
import { WorkerSafety } from './components/safety/WorkerSafety';
import { DigitalTwinView } from './components/digital-twin/DigitalTwinView';
import { AlertsCenter } from './components/alerts/AlertsCenter';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { DeviceFleetView } from './components/devices/DeviceFleetView';

export const App: React.FC = () => {
  // Connect to live WebSocket telemetry stream
  useWebSocket("ws://localhost:8000/ws/unified");
  const { activeTab } = useMechGuardStore();

  return (
    <div className="min-h-screen bg-[#080F1B] text-slate-100 flex flex-col font-sans">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-6 bg-[#080F1B]/95">
          {activeTab === 'live-ops' && <LiveOperations />}
          {activeTab === 'machine' && <MachineHealth />}
          {activeTab === 'safety' && <WorkerSafety />}
          {activeTab === 'twin' && <DigitalTwinView />}
          {activeTab === 'alerts' && <AlertsCenter />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'devices' && <DeviceFleetView />}
        </main>
      </div>
    </div>
  );
};

export default App;
