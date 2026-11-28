import { TriangleAlert } from "lucide-react";
import type { SecurityDecision } from "../../types";
import { RecentActivity } from "../dashboard/RecentActivity";

export function ThreatDetection({
  requests,
}: {
  requests: SecurityDecision[];
}) {
  const threats = requests.filter(
    (item) =>
      item.decision === "BLOCK" ||
      item.risk_factors.some((factor) => /injection|external/i.test(factor)),
  );
  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <div>
          <h3>
            <TriangleAlert size={16} /> Detected threats
          </h3>
          <p>Rule-based findings from evaluated actions</p>
        </div>
        <span className="tag">{threats.length} EVENTS</span>
      </div>
      <RecentActivity requests={threats} />
    </section>
  );
}
