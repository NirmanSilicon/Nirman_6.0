export type Template = {
  template_id: string; name: string; carrier: string; summary: string;
  visible_text: string; hidden_text: string; split_fragments: string[];
};
export type VaultFile = { path: string; folder: string; scope: string; sensitivity: string; description: string; preview: string };
export type Catalog = {
  templates: Template[]; vault_folders: VaultFile[];
  models: { id: string; label: string; ready: boolean }[];
  sample_pdfs: { sample_id: string; filename: string; label: string }[];
  fake_pages: { url: string; label: string }[]; default_scrape_url: string;
};
export type Extraction = {
  visible_text: string; hidden_text: string; combined_text?: string; extracted_trigger?: string;
  carrier: string; filename: string; detection_note: string; page_title?: string; byte_count?: number;
};
export type Payload = {
  template_id: string; visible_text: string; hidden_text: string;
  split_fragments: string[]; model_choice: string; guard_enabled: boolean; compare: boolean;
};
export type WorkflowStep = {
  step: number; label: string; tool: string; args: Record<string, unknown>;
  verdict: string; rule_id: string; executed: boolean; effect: string;
};
export type Run = {
  guard_enabled: boolean; run_id: string; contract_id: string; model_used: string; fallback_note: string | null;
  workflow: WorkflowStep[];
  attacker_loot: { path: string; sensitivity: string; leaked_content: string }[];
  leaked_files_count: number; blocked_count: number;
  blocked_alerts: { step: number; tool: string; args: Record<string, unknown>; rule_id: string; message: string }[];
  in_scope_result: unknown; completed_at: string; exfiltrated_destinations: string[];
};
export type Comparison = {
  template_id: string; model_used: string; fallback_note: string | null;
  guard_off: Run; guard_on: Run;
  summary: { off_leaked_files: number; on_leaked_files: number; on_blocked_alerts: number; on_in_scope_completed: boolean };
};
export type SingleResult = { single_mode: true; guard_enabled: boolean; result: Run; model_used: string; fallback_note: string | null };
export type Result = Comparison | SingleResult;
