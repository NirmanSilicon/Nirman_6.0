import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SecurityDecision } from "../../types";

export function ActivityChart({ requests }: { requests: SecurityDecision[] }) {
  const data = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(Date.now() - (6 - index) * 86400000);
        const dayRequests = requests.filter(
          (request) =>
            new Date(request.timestamp).toDateString() === date.toDateString(),
        );
        return {
          day: date.toLocaleDateString(undefined, { weekday: "short" }),
          allowed: dayRequests.filter((item) => item.decision === "ALLOW")
            .length,
          blocked: dayRequests.filter((item) => item.decision === "BLOCK")
            .length,
        };
      }),
    [requests],
  );
  return (
    <section className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h3>Security activity</h3>
          <p>Request decisions over the last 7 days</p>
        </div>
        <span className="select-like">Last 7 days</span>
      </div>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid stroke="#1c2940" vertical={false} />
            <XAxis
              dataKey="day"
              stroke="#62718a"
              tickLine={false}
              axisLine={false}
            />
            <YAxis stroke="#62718a" tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                background: "#111b2d",
                border: "1px solid #26344d",
                borderRadius: 10,
              }}
            />
            <Area
              type="monotone"
              dataKey="allowed"
              stroke="#3a9df5"
              fill="#3a9df526"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="blocked"
              stroke="#ff667a"
              fill="none"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="legend">
        <span>
          <i style={{ background: "#3a9df5" }} /> Allowed
        </span>
        <span>
          <i style={{ background: "#ff667a" }} /> Blocked
        </span>
      </div>
    </section>
  );
}
