import type { SecurityDecision } from "../../types";

const color: Record<string, string> = {
  ALLOW: "#37d6a2",
  BLOCK: "#ff667a",
  "HUMAN APPROVAL": "#ffb454",
};
export function RecentActivity({ requests }: { requests: SecurityDecision[] }) {
  if (!requests.length)
    return (
      <div className="empty">
        <p>
          No security events yet. Run a demo scenario to populate this table.
        </p>
      </div>
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>REQUEST / AGENT</th>
            <th>ACTION</th>
            <th>RESOURCE</th>
            <th>RISK</th>
            <th>DECISION</th>
            <th>TIME</th>
          </tr>
        </thead>
        <tbody>
          {requests.slice(0, 6).map((item) => (
            <tr key={item.id}>
              <td>
                <b>{item.id}</b>
                <small className="cell-sub">{item.agent_name}</small>
              </td>
              <td>{item.action_type.replaceAll("_", " ")}</td>
              <td>{item.resource}</td>
              <td>
                <span className="risk-score">
                  {item.risk_score} <small>{item.risk_category}</small>
                </span>
              </td>
              <td>
                <span
                  className="status"
                  style={{
                    color: color[item.decision],
                    background: `${color[item.decision]}18`,
                  }}
                >
                  {item.decision}
                </span>
                <small className="cell-sub">
                  {item.approval_status
                    ? `Approval ${item.approval_status} · `
                    : ""}
                  {item.reason}
                </small>
              </td>
              <td>{new Date(item.timestamp).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
