import React, { useState } from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { 
  BarChart3, 
  Download, 
  TrendingUp, 
  ShieldCheck, 
  Clock, 
  Calendar, 
  FileSpreadsheet,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';

export const AnalyticsView: React.FC = () => {
  const { history, alerts } = useMechGuardStore();
  const [timeRange, setTimeRange] = useState("Last 24 Hours");

  const incidentData = [
    { name: "Missing Helmet", value: 8, color: "#FB7A82" },
    { name: "Hazard Zone Entry", value: 5, color: "#F5B95E" },
    { name: "Vibration Anomaly", value: 6, color: "#38D6E8" },
    { name: "Thermal Dissipation", value: 3, color: "#8B5CF6" },
    { name: "Motor Jam / Current", value: 2, color: "#61E7AD" },
  ];

  const shiftData = [
    { shift: "Shift A (Morning)", compliance: 96, uptime: 99.2 },
    { shift: "Shift B (Evening)", compliance: 91, uptime: 98.4 },
    { shift: "Shift C (Night)", compliance: 88, uptime: 97.9 },
  ];

  const handleDownloadCsv = () => {
    window.open("http://localhost:8000/api/v1/analytics/export-csv", "_blank");
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#38D6E8]/10 border border-[#38D6E8]/30">
            <BarChart3 className="w-6 h-6 text-[#38D6E8]" />
          </div>
          <div>
            <h2 className="text-xl font-heading font-bold text-slate-100">
              Historical Analytics & Industrial Compliance
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregated uptime metrics, incident frequency distribution, and audit reporting
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#080F1B] border border-slate-700 text-xs font-mono text-slate-200"
          >
            <option>Last 1 Hour</option>
            <option>Last 24 Hours</option>
            <option>Last 7 Days</option>
          </select>

          <button
            onClick={handleDownloadCsv}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#13283D] border border-[#38D6E8]/40 text-xs font-mono text-[#38D6E8] hover:bg-[#38D6E8]/10 transition shadow-glow"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Download Full CSV
          </button>
        </div>
      </div>

      {/* 4 Stat KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="glass-card p-4">
          <span className="text-xs text-slate-400 block mb-1">PLANT AVAILABILITY</span>
          <div className="text-2xl font-bold text-[#61E7AD]">99.4%</div>
          <span className="text-[10px] text-slate-500 mt-1 block">MTBF: 420.5 Operating Hours</span>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-slate-400 block mb-1">SAFETY COMPLIANCE</span>
          <div className="text-2xl font-bold text-[#38D6E8]">94.2%</div>
          <span className="text-[10px] text-slate-500 mt-1 block">+2.4% vs previous weekly shift</span>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-slate-400 block mb-1">ANOMALY INCIDENTS</span>
          <div className="text-2xl font-bold text-[#F5B95E]">24 Total</div>
          <span className="text-[10px] text-slate-500 mt-1 block">18 Warning / 6 Critical</span>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-slate-400 block mb-1">PREVENTED DOWNTIME</span>
          <div className="text-2xl font-bold text-[#8B5CF6]">3.8 Hours</div>
          <span className="text-[10px] text-slate-500 mt-1 block">Estimated ₹42,000 saved</span>
        </div>
      </div>

      {/* Incident Breakdown & Shift Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incident Distribution Donut */}
        <div className="glass-card p-5">
          <h3 className="font-heading font-semibold text-sm text-slate-100 mb-2">
            Incident Breakdown by Category
          </h3>
          <p className="text-[11px] text-slate-400 mb-4">
            Safety non-compliance vs machine mechanical degradations
          </p>

          <div className="h-60 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={incidentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {incidentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#080F1B', borderColor: '#38D6E8', borderRadius: '8px', fontSize: '11px' }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono mt-2">
            {incidentData.map((item, i) => (
              <span key={i} className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name} ({item.value})
              </span>
            ))}
          </div>
        </div>

        {/* Shift Compliance Comparison */}
        <div className="glass-card p-5">
          <h3 className="font-heading font-semibold text-sm text-slate-100 mb-2">
            Shift-by-Shift Performance Metrics
          </h3>
          <p className="text-[11px] text-slate-400 mb-4">
            PPE compliance rate & mechanical operating uptime by factory shift
          </p>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shiftData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="shift" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" domain={[80, 100]} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#080F1B', borderColor: '#38D6E8', borderRadius: '8px', fontSize: '11px' }} />
                <Bar dataKey="compliance" name="PPE Compliance %" fill="#38D6E8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="uptime" name="Machine Uptime %" fill="#61E7AD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
