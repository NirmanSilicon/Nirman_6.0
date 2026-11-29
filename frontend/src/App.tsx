import { useCallback, useEffect, useState } from "react";
import { Layout } from "./components/layout/Layout";
import { api } from "./services/api";
import type {
  Agent,
  DashboardStats,
  PageKey,
  Resource,
  RiskSettings,
  SecurityDecision,
} from "./types";
import { Dashboard } from "./pages/Dashboard";
import { Agents } from "./pages/Agents";
import { Security } from "./pages/Security";
import { Approvals } from "./pages/Approvals";
import { Audit } from "./pages/Audit";
import { Resources } from "./pages/Resources";
import { Settings } from "./pages/Settings";

const EMPTY_STATS: DashboardStats = {
  agents: 0,
  requests: 0,
  allowed: 0,
  blocked: 0,
  pending: 0,
  threats: 0,
};
const EMPTY_SETTINGS: RiskSettings = { allow_max: 29, approval_max: 79 };

export default function App() {
  const [page, setPage] = useState<PageKey>("Overview");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [requests, setRequests] = useState<SecurityDecision[]>([]);
  const [approvals, setApprovals] = useState<SecurityDecision[]>([]);
  const [audit, setAudit] = useState<SecurityDecision[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [
        agentRows,
        requestRows,
        pendingRows,
        auditRows,
        resourceRows,
        statRows,
        policy,
      ] = await Promise.all([
        api.agents(),
        api.requests(),
        api.approvals(),
        api.auditLogs(),
        api.resources(),
        api.stats(),
        api.settings(),
      ]);
      setAgents(agentRows);
      setRequests(requestRows);
      setApprovals(pendingRows);
      setAudit(auditRows);
      setResources(resourceRows);
      setStats(statRows);
      setSettings(policy);
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : "Could not connect to the AgentTrust API.",
      );
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function registerAgent(name: string) {
    await api.createAgent({
      name,
      type: "Custom",
      permissions: ["read_file:public"],
    });
    await refresh();
    setToast("Agent registered.");
  }
  async function toggleAgent(id: string) {
    await api.toggleAgent(id);
    await refresh();
  }
  async function resolveApproval(id: string, approved: boolean) {
    await (approved ? api.approve(id) : api.reject(id));
    await refresh();
    setToast(
      approved
        ? "Approved; simulated resource access granted."
        : "Request rejected.",
    );
  }
  async function saveSettings(next: RiskSettings) {
    const saved = await api.updateSettings(next);
    setSettings(saved);
  }

  let content;
  switch (page) {
    case "Overview":
      content = (
        <Dashboard
          stats={stats}
          requests={requests}
          onRefresh={() => void refresh()}
          onAudit={() => setPage("Audit Logs")}
        />
      );
      break;
    case "AI Agents":
      content = (
        <Agents
          agents={agents}
          search={search}
          onToggle={toggleAgent}
          onRegister={registerAgent}
        />
      );
      break;
    case "Security Monitor":
    case "Threat Detection":
    case "Risk Analysis":
      content = (
        <Security
          page={page}
          agents={agents}
          requests={requests}
          onEvaluated={refresh}
        />
      );
      break;
    case "Approval Center":
      content = <Approvals items={approvals} onResolve={resolveApproval} />;
      break;
    case "Audit Logs":
      content = <Audit logs={audit} search={search} />;
      break;
    case "Protected Resources":
      content = <Resources resources={resources} />;
      break;
    case "Settings":
      content = <Settings settings={settings} onSave={saveSettings} />;
      break;
  }
  return (
    <>
      <Layout
        page={page}
        pending={stats.pending}
        search={search}
        onSearch={setSearch}
        onNavigate={setPage}
      >
        {content}
      </Layout>
      {toast && (
        <div className="toast">
          <span className="live-dot" />
          {toast}
          <button onClick={() => setToast("")}>×</button>
        </div>
      )}
    </>
  );
}
