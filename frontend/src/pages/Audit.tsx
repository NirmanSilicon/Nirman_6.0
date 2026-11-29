import type { SecurityDecision } from "../types";
import { AuditLogs } from "../components/audit/AuditLogs";

export function Audit({
  logs,
  search,
}: {
  logs: SecurityDecision[];
  search: string;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">IMMUTABLE DEMO RECORD</div>
          <h1>Audit Logs</h1>
          <p>Search, filter, and export recorded security decisions.</p>
        </div>
      </div>
      <AuditLogs logs={logs} search={search} />
    </>
  );
}
