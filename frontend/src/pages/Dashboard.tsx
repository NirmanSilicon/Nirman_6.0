import { ChevronRight, RefreshCw } from "lucide-react";
import { useMemo } from "react";
import type { DashboardStats, SecurityDecision } from "../types";
import { ActivityChart } from "../components/dashboard/ActivityChart";
import { RecentActivity } from "../components/dashboard/RecentActivity";
import { StatsCards } from "../components/dashboard/StatsCards";

export function Dashboard({
  stats,
  requests,
  onRefresh,
  onAudit,
}: {
  stats: DashboardStats;
  requests: SecurityDecision[];
  onRefresh: () => void;
  onAudit: () => void;
}) {
  const risk = useMemo(
    () =>
      ["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((category) => ({
        name: category,
        value:
          requests.filter((item) => item.risk_category === category).length ||
          1,
      })),
    [requests],
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {new Date()
              .toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })
              .toUpperCase()}{" "}
            <span /> LIVE MONITORING
          </div>
          <h1>Overview</h1>
          <p>Monitor your AI agent security posture in real time.</p>
        </div>
        <button className="secondary" onClick={onRefresh}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <StatsCards stats={stats} />
      <section className="chart-grid">
        <ActivityChart requests={requests} />
        <div className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>Risk distribution</h3>
              <p>Evaluated requests by risk category</p>
            </div>
          </div>
          <div className="risk-bars">
            {risk.map((item) => (
              <div key={item.name}>
                <span>{item.name}</span>
                <strong>{item.value}</strong>
                <div>
                  <i
                    style={{
                      width: `${Math.min((item.value / Math.max(requests.length, 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="panel table-panel">
        <div className="panel-head">
          <div>
            <h3>Recent security events</h3>
            <p>Latest decisions from the backend policy engine</p>
          </div>
          <button className="text-btn" onClick={onAudit}>
            View audit logs <ChevronRight size={15} />
          </button>
        </div>
        <RecentActivity requests={requests} />
      </section>
    </>
  );
}
