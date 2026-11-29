import { Check, X } from "lucide-react";
import type { SecurityDecision } from "../../types";

export function ApprovalCenter({
  items,
  onResolve,
}: {
  items: SecurityDecision[];
  onResolve: (id: string, approved: boolean) => Promise<void>;
}) {
  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <div>
          <h3>Pending human review</h3>
          <p>Only authorized elevated-risk actions can appear here.</p>
        </div>
        <span className="tag">{items.length} PENDING</span>
      </div>
      {!items.length ? (
        <div className="empty">
          <p>
            No requests are waiting. Run the “Delete important file” demo
            scenario.
          </p>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>REQUEST / AGENT</th>
                <th>ACTION</th>
                <th>RESOURCE</th>
                <th>RISK</th>
                <th>REASON</th>
                <th>REVIEW</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <b>{item.id}</b>
                    <small className="cell-sub">{item.agent_name}</small>
                  </td>
                  <td>{item.action_type.replaceAll("_", " ")}</td>
                  <td>{item.resource}</td>
                  <td>{item.risk_score}</td>
                  <td>{item.reason}</td>
                  <td>
                    <button
                      className="approve"
                      onClick={() => void onResolve(item.id, true)}
                    >
                      <Check size={14} /> Approve
                    </button>{" "}
                    <button
                      className="reject"
                      onClick={() => void onResolve(item.id, false)}
                    >
                      <X size={14} /> Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
