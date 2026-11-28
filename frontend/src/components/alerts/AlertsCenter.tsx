import React, { useState } from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { 
  BellRing, 
  Download, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Eye,
  FileSpreadsheet
} from 'lucide-react';

export const AlertsCenter: React.FC = () => {
  const { alerts, updateAlertStatus } = useMechGuardStore();
  const [selectedEvidence, setSelectedEvidence] = useState<string | null>(null);

  const handleDownloadCsv = () => {
    window.open("http://localhost:8000/api/v1/analytics/export-csv", "_blank");
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-100 flex items-center gap-2.5">
            <BellRing className="w-5 h-5 text-[#38D6E8]" />
            Incident Alerts & Compliance Log
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time auditable record of consolidated machine anomalies and safety violations
          </p>
        </div>

        <button
          onClick={handleDownloadCsv}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#13283D] border border-[#38D6E8]/30 text-xs font-mono text-[#38D6E8] hover:bg-[#38D6E8]/10 transition shadow-glow"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export Incident CSV (P0)
        </button>
      </div>

      {/* Alerts Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#080F1B]/80 text-slate-400 font-mono border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">ALERT ID</th>
                <th className="py-3 px-4">TIMESTAMP</th>
                <th className="py-3 px-4">INCIDENT TYPE</th>
                <th className="py-3 px-4">SEVERITY</th>
                <th className="py-3 px-4">RISK SCORE</th>
                <th className="py-3 px-4">RECOMMENDATION</th>
                <th className="py-3 px-4">STATUS</th>
                <th className="py-3 px-4 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 font-mono">
                    No active or historical alerts recorded.
                  </td>
                </tr>
              ) : (
                alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-[#13283D]/40 transition">
                    <td className="py-3 px-4 font-mono font-medium text-[#38D6E8]">
                      {alert.id}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {alert.timestamp}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-200">
                      {alert.incident_type}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                        alert.severity === "CRITICAL"
                          ? "bg-[#FB7A82]/20 text-[#FB7A82] border-[#FB7A82]/40"
                          : "bg-[#F5B95E]/20 text-[#F5B95E] border-[#F5B95E]/40"
                      }`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">
                      <span className={alert.risk_score >= 80 ? "text-[#FB7A82]" : "text-[#F5B95E]"}>
                        {alert.risk_score} / 100
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 max-w-xs truncate">
                      {alert.recommendation}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                        alert.status === "NEW"
                          ? "bg-rose-500/20 text-rose-300"
                          : alert.status === "ACKNOWLEDGED"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-emerald-500/20 text-emerald-300"
                      }`}>
                        {alert.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {alert.status === "NEW" && (
                        <button
                          onClick={() => updateAlertStatus(alert.id, "ACKNOWLEDGED")}
                          className="px-2 py-1 rounded bg-[#13283D] border border-slate-700 hover:border-[#38D6E8] text-[11px] text-slate-200"
                        >
                          Acknowledge
                        </button>
                      )}
                      {alert.status !== "RESOLVED" && (
                        <button
                          onClick={() => updateAlertStatus(alert.id, "RESOLVED")}
                          className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 hover:bg-emerald-500/30 text-[11px] text-emerald-300"
                        >
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
