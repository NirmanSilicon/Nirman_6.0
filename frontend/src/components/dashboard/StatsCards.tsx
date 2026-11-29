import {
  Activity,
  Bot,
  ClipboardCheck,
  LockKeyhole,
  Shield,
  TriangleAlert,
} from "lucide-react";
import type { DashboardStats } from "../../types";

export function StatsCards({ stats }: { stats: DashboardStats }) {
  const cards = [
    ["Total AI Agents", stats.agents, Bot, "#8371ff"],
    ["Total Requests", stats.requests, Activity, "#22c7dc"],
    ["Allowed Actions", stats.allowed, Shield, "#37d6a2"],
    ["Blocked Actions", stats.blocked, LockKeyhole, "#ff667a"],
    ["Pending Approvals", stats.pending, ClipboardCheck, "#ffb454"],
    ["Detected Threats", stats.threats, TriangleAlert, "#f276b5"],
  ] as const;
  return (
    <section className="stat-grid">
      {cards.map(([label, value, Icon, color]) => (
        <article className="stat-card" key={label}>
          <div className="stat-top">
            <span>{label}</span>
            <div style={{ color }}>
              <Icon size={18} />
            </div>
          </div>
          <strong>{value}</strong>
          <small>
            <span className="live-dot" /> Updated just now
          </small>
        </article>
      ))}
    </section>
  );
}
