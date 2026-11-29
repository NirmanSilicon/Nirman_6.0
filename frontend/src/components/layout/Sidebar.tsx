import React from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { 
  LayoutDashboard, 
  Activity, 
  ShieldCheck, 
  Box, 
  BellRing, 
  BarChart3, 
  Cpu
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, alerts } = useMechGuardStore();

  const unreadAlerts = alerts.filter(a => a.status === "NEW").length;

  const navItems = [
    { id: "live-ops", label: "Live Operations", icon: LayoutDashboard, badge: null },
    { id: "machine", label: "Machine Health", icon: Activity, badge: null },
    { id: "safety", label: "Worker Safety", icon: ShieldCheck, badge: null },
    { id: "twin", label: "3D Digital Twin", icon: Box, badge: "P1" },
    { id: "alerts", label: "Alert Centre", icon: BellRing, badge: unreadAlerts > 0 ? unreadAlerts : null },
    { id: "analytics", label: "Analytics & CSV", icon: BarChart3, badge: null },
    { id: "devices", label: "Device Fleet", icon: Cpu, badge: null },
  ];

  return (
    <aside className="w-64 border-r border-[#38D6E8]/15 bg-[#080F1B]/95 flex flex-col justify-between p-4 z-10">
      <div className="space-y-6">
        <div className="px-3 pt-2">
          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
            Command Modules
          </p>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[#38D6E8]/15 text-[#38D6E8] border border-[#38D6E8]/30 shadow-[0_0_15px_rgba(56,214,232,0.15)]"
                    : "text-slate-400 hover:text-slate-100 hover:bg-[#13283D]/50 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? "text-[#38D6E8]" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && (
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                    typeof item.badge === "number"
                      ? "bg-[#FB7A82] text-black"
                      : "bg-[#13283D] text-[#38D6E8] border border-[#38D6E8]/30"
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Industrial Protocol Status Footer */}
      <div className="p-3.5 rounded-xl bg-[#13283D]/40 border border-slate-800 text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Ingestion Path</span>
          <span className="text-[#38D6E8] font-mono font-semibold">MQTT + HTTP</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Inference Rate</span>
          <span className="text-emerald-400 font-mono">100 Hz / 1s win</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">ML Model</span>
          <span className="text-[#8B5CF6] font-mono">IsoForest v1.0</span>
        </div>
      </div>
    </aside>
  );
};
