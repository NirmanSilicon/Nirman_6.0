import {
  Activity,
  Bot,
  ChartNoAxesCombined,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  ScanEye,
  ScrollText,
  Settings,
  Shield,
  TriangleAlert,
  X,
} from "lucide-react";
import type { PageKey } from "../../types";

const items = [
  ["Overview", LayoutDashboard],
  ["AI Agents", Bot],
  ["Security Monitor", ScanEye],
  ["Threat Detection", TriangleAlert],
  ["Risk Analysis", ChartNoAxesCombined],
  ["Approval Center", ClipboardCheck],
  ["Audit Logs", ScrollText],
  ["Protected Resources", Database],
  ["Settings", Settings],
] as const;

export function Sidebar({
  page,
  pending,
  onNavigate,
  mobileOpen,
  onClose,
}: {
  page: PageKey;
  pending: number;
  onNavigate: (page: PageKey) => void;
  mobileOpen: boolean;
  onClose: () => void;
}) {
  return (
    <>
      {mobileOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close menu"
          onClick={onClose}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "show" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <img src="/logo.svg" width="24" height="24" alt="" />
          </div>
          <div>
            <b>AgentTrust</b>
            <small>SECURITY CONTROL PLANE</small>
          </div>
          <button className="close-menu" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="workspace">
          <span className="live-dot" />
          ALL SYSTEMS OPERATIONAL
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {items.map(([label, Icon]) => (
            <button
              key={label}
              className={`nav-item ${page === label ? "active" : ""}`}
              onClick={() => {
                onNavigate(label);
                onClose();
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
              {label === "Approval Center" && pending > 0 && <em>{pending}</em>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="safe-box">
            <Shield size={17} />
            <div>
              <b>Protection active</b>
              <small>Policy engine running</small>
            </div>
            <span />
          </div>
          <div className="profile">
            <div className="avatar">AD</div>
            <div>
              <b>Security Admin</b>
              <small>Administrator</small>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
