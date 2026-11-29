import type {
  Agent,
  DashboardStats,
  DemoScenario,
  Resource,
  RiskSettings,
  SecurityDecision,
  SecurityInput,
} from "../types";

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = init?.body instanceof FormData;
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `API error ${response.status}`);
  }
  return response.json() as Promise<T>;
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

export const api = {
  agents: () => request<Agent[]>("/agents"),
  createAgent: (body: { name: string; type: string; permissions: string[] }) =>
    request<Agent>("/agents", json("POST", body)),
  toggleAgent: (id: string) =>
    request<Agent>(`/agents/${id}/toggle`, { method: "PATCH" }),
  scenarios: () => request<DemoScenario[]>("/scenarios"),
  evaluate: (body: SecurityInput, file?: File | null) => {
    const form = new FormData();
    form.set("agent_id", body.agent_id);
    form.set("action_type", body.action_type);
    form.set("resource", body.resource);
    form.set("description", body.description);
    if (file) form.set("file", file, file.name);
    return request<SecurityDecision>("/security/evaluate", {
      method: "POST",
      body: form,
    });
  },
  requests: () => request<SecurityDecision[]>("/requests"),
  approvals: () => request<SecurityDecision[]>("/approvals"),
  approve: (id: string) =>
    request<SecurityDecision>(`/approvals/${id}/approve`, { method: "POST" }),
  reject: (id: string) =>
    request<SecurityDecision>(`/approvals/${id}/reject`, { method: "POST" }),
  auditLogs: () => request<SecurityDecision[]>("/audit-logs"),
  resources: () => request<Resource[]>("/resources"),
  stats: () => request<DashboardStats>("/dashboard/stats"),
  settings: () => request<RiskSettings>("/settings"),
  updateSettings: (body: RiskSettings) =>
    request<RiskSettings>("/settings", json("PUT", body)),
};
