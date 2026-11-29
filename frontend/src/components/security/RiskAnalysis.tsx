import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SecurityDecision } from "../../types";

const color: Record<string, string> = {
  ALLOW: "#37d6a2",
  BLOCK: "#ff667a",
  "HUMAN APPROVAL": "#ffb454",
};
export function RiskAnalysis({ requests }: { requests: SecurityDecision[] }) {
  const rows = [...requests].slice(0, 12).reverse();
  return (
    <section className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h3>Risk scores by request</h3>
          <p>Low 0–29 · Medium 30–59 · High 60–79 · Critical 80–100</p>
        </div>
      </div>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows}>
            <CartesianGrid stroke="#1c2940" vertical={false} />
            <XAxis
              dataKey="id"
              stroke="#62718a"
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[0, 100]}
              stroke="#62718a"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                background: "#111b2d",
                border: "1px solid #26344d",
                borderRadius: 10,
              }}
            />
            <Bar dataKey="risk_score" radius={[5, 5, 0, 0]}>
              {rows.map((item) => (
                <Cell key={item.id} fill={color[item.decision]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
