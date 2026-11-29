import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import type { SecurityDecision } from "../../types";
import { RecentActivity } from "../dashboard/RecentActivity";

export function AuditLogs({
  logs,
  search,
}: {
  logs: SecurityDecision[];
  search: string;
}) {
  const [decision, setDecision] = useState("ALL");
  const [agent, setAgent] = useState("ALL");
  const [date, setDate] = useState("");
  const agents = [...new Set(logs.map((item) => item.agent_name))].sort();
  const rows = useMemo(
    () =>
      logs.filter(
        (item) =>
          (decision === "ALL" || item.decision === decision) &&
          (agent === "ALL" || item.agent_name === agent) &&
          (!date || item.timestamp.slice(0, 10) === date) &&
          JSON.stringify(item).toLowerCase().includes(search.toLowerCase()),
      ),
    [logs, decision, agent, date, search],
  );
  function exportCsv() {
    const quote = (value: unknown) =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;
    const data = [
      "Request ID,Agent,Action,Resource,Risk,Decision,Reason,Timestamp",
      ...rows.map((item) =>
        [
          item.id,
          item.agent_name,
          item.action_type,
          item.resource,
          item.risk_score,
          item.decision,
          item.reason,
          item.timestamp,
        ]
          .map(quote)
          .join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
    link.download = "agenttrust-audit.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }
  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <div>
          <h3>Security audit trail</h3>
          <p>Backend recorded decisions and administrator actions</p>
        </div>
        <div className="toolbar">
          <select
            value={decision}
            onChange={(event) => setDecision(event.target.value)}
          >
            <option>ALL</option>
            <option>ALLOW</option>
            <option>BLOCK</option>
            <option>HUMAN APPROVAL</option>
          </select>
          <select
            value={agent}
            onChange={(event) => setAgent(event.target.value)}
          >
            <option value="ALL">All agents</option>
            {agents.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <input
            aria-label="Filter by date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <button className="secondary" onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>
      <RecentActivity requests={rows} />
    </section>
  );
}
