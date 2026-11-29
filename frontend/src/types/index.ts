export type PageKey =
  | "Overview"
  | "AI Agents"
  | "Security Monitor"
  | "Threat Detection"
  | "Risk Analysis"
  | "Approval Center"
  | "Audit Logs"
  | "Protected Resources"
  | "Settings";
export type Agent = {
  id: string;
  name: string;
  type: string;
  active: boolean;
  permissions: string[];
  requests: number;
};
export type Decision = "ALLOW" | "BLOCK" | "HUMAN APPROVAL";
export type SecurityDecision = {
  id: string;
  agent_id: string;
  agent_name: string;
  action_type: string;
  resource: string;
  description: string;
  risk_score: number;
  risk_category: string;
  risk_factors: string[];
  decision: Decision;
  reason: string;
  approval_status?: string;
  timestamp: string;
  resource_accessed: boolean;
  file_scan?: FileScan | null;
};
export type FileScan = {
  file_name: string;
  file_type: string;
  size_bytes: number;
  verdict: "CLEAN" | "SUSPICIOUS";
  checks: string[];
  summary: string;
};
export type Resource = { name: string; type: string; sensitivity: string };
export type DashboardStats = {
  agents: number;
  requests: number;
  allowed: number;
  blocked: number;
  pending: number;
  threats: number;
};
export type SecurityInput = {
  agent_id: string;
  action_type: string;
  resource: string;
  description: string;
};
export type DemoScenario = {
  name: string;
  agent: string;
  action_type: string;
  resource: string;
  description: string;
};
export type RiskSettings = { allow_max: number; approval_max: number };
