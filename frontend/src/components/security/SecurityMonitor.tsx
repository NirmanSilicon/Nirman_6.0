import { useEffect, useRef, useState } from "react";
import { LockKeyhole, Paperclip, Play, Shield, X } from "lucide-react";
import type {
  Agent,
  DemoScenario,
  SecurityDecision,
  SecurityInput,
} from "../../types";
import { api } from "../../services/api";

export function SecurityMonitor({
  agents,
  onEvaluated,
}: {
  agents: Agent[];
  onEvaluated: () => Promise<void>;
}) {
  const [scenarios, setScenarios] = useState<DemoScenario[]>([]);
  const [form, setForm] = useState<SecurityInput>({
    agent_id: "agt-research",
    action_type: "read_file",
    resource: "public",
    description: "",
  });
  const [result, setResult] = useState<SecurityDecision | null>(null);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    api
      .scenarios()
      .then(setScenarios)
      .catch(() => setScenarios([]));
  }, []);
  async function run(input: SecurityInput, file: File | null = attachment) {
    setBusy(true);
    setError("");
    try {
      setResult(await api.evaluate(input, file));
      await onEvaluated();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not evaluate request.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="monitor-grid">
        <section className="panel form-panel">
          <div className="panel-head">
            <div>
              <h3>Evaluate an agent action</h3>
              <p>Every request is checked before resource access.</p>
            </div>
            <span className="tag">PRE-EXECUTION</span>
          </div>
          <label>
            AI AGENT
            <select
              value={form.agent_id}
              onChange={(event) =>
                setForm({ ...form, agent_id: event.target.value })
              }
            >
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                  {agent.active ? "" : " (disabled)"}
                </option>
              ))}
            </select>
          </label>
          <label>
            ACTION TYPE
            <select
              value={form.action_type}
              onChange={(event) => {
                const action_type = event.target.value;
                const resource = ["delete_file", "write_file"].includes(
                  action_type,
                )
                  ? "company_files"
                  : action_type === "access_database"
                    ? "financial_db"
                    : form.resource;
                const permission = `${action_type}:${resource}`;
                const authorizedAgent = agents.find(
                  (agent) =>
                    agent.active && agent.permissions.includes(permission),
                );
                setForm({
                  ...form,
                  action_type,
                  resource,
                  agent_id: authorizedAgent?.id ?? form.agent_id,
                });
              }}
            >
              {[
                "read_file",
                "write_file",
                "delete_file",
                "access_database",
                "api_request",
                "send_external_data",
              ].map((action) => (
                <option key={action} value={action}>
                  {action.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            REQUESTED RESOURCE
            <select
              value={form.resource}
              onChange={(event) =>
                setForm({ ...form, resource: event.target.value })
              }
            >
              <option value="public">Public Research</option>
              <option value="company_files">Company Files</option>
              <option value="financial_db">Financial Database</option>
              <option value="customer_records">Customer Records</option>
              <option value="support_api">Support API</option>
              <option value="research_api">Research API</option>
              <option value="internal_api">Internal API</option>
              <option value="external_endpoint">External Endpoint</option>
            </select>
          </label>
          <label>
            ACTION DESCRIPTION
            <textarea
              rows={4}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="Describe what the agent wants to do"
            />
          </label>
          <div className="attachment-picker">
            <input
              ref={fileInput}
              className="visually-hidden"
              type="file"
              onChange={(event) => {
                setAttachment(event.target.files?.[0] ?? null);
                setResult(null);
                setError("");
              }}
            />
            <button
              className="secondary"
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={busy}
            >
              <Paperclip size={15} /> Attach File
            </button>
            <small>
              One file per request · 10 MB maximum · server checks file type
            </small>
          </div>
          {attachment && (
            <div className="attachment-card">
              <div className="attachment-file-icon">
                <Paperclip size={17} />
              </div>
              <div className="attachment-file-info">
                <b title={attachment.name}>{attachment.name}</b>
                <small>
                  {attachment.type || `.${attachment.name.split(".").pop()}`} ·{" "}
                  {formatFileSize(attachment.size)}
                </small>
              </div>
              <button
                className="remove-file"
                type="button"
                onClick={() => {
                  setAttachment(null);
                  setResult(null);
                  if (fileInput.current) fileInput.current.value = "";
                }}
                disabled={busy}
              >
                <X size={14} /> Remove File
              </button>
            </div>
          )}
          <button
            className="primary full"
            disabled={busy || !form.description.trim()}
            onClick={() => void run(form)}
          >
            <Play size={15} />
            {busy ? "Evaluating..." : "Evaluate request"}
          </button>
          <p className="form-note">
            <LockKeyhole size={14} /> Policy runs before simulated resource
            access.
          </p>
          {error && <p className="error-text">{error}</p>}
          {result && (
            <div
              className="decision-result"
              style={{
                borderColor:
                  result.decision === "ALLOW"
                    ? "#37d6a2"
                    : result.decision === "BLOCK"
                      ? "#ff667a"
                      : "#ffb454",
              }}
            >
              <b>{result.decision}</b>
              <span>
                Risk {result.risk_score} · {result.risk_category}
              </span>
              <small>{result.reason}</small>
            </div>
          )}
          {result?.file_scan && (
            <div
              className={`file-scan-result ${result.file_scan.verdict === "CLEAN" ? "scan-clean" : "scan-suspicious"}`}
            >
              <div className="scan-result-heading">
                <b>File scan: {result.file_scan.verdict}</b>
                <span>
                  {result.file_scan.file_type} ·{" "}
                  {formatFileSize(result.file_scan.size_bytes)}
                </span>
              </div>
              <small className="scan-filename">
                {result.file_scan.file_name}
              </small>
              <p>{result.file_scan.summary}</p>
              <ul>
                {result.file_scan.checks.map((check) => (
                  <li key={check}>{check}</li>
                ))}
              </ul>
              <small className="scan-disclaimer">
                Basic checks only; this is not a malware-detection guarantee.
              </small>
            </div>
          )}
        </section>
        <section className="panel pipeline-panel">
          <div className="panel-head">
            <div>
              <h3>Security pipeline</h3>
              <p>Decision before protected-resource access</p>
            </div>
          </div>
          {[
            "Agent identity",
            "Permission engine",
            "Prompt injection detector",
            "Risk scoring",
            "Policy enforcement",
            "Protected resource",
          ].map((stage, index) => (
            <div className="pipeline-step" key={stage}>
              <span className="step-icon">
                {index === 5 ? <LockKeyhole size={15} /> : <Shield size={15} />}
              </span>
              <span>
                <b>{stage}</b>
                <small>
                  {
                    [
                      "Verify registration and active status",
                      "Match action and resource permissions",
                      "Scan description for suspicious instructions",
                      "Calculate a 0–100 risk score",
                      "Choose ALLOW, BLOCK, or approval",
                      "Simulated access only when permitted",
                    ][index]
                  }
                </small>
              </span>
            </div>
          ))}
        </section>
      </div>
      <section className="panel scenarios">
        <div className="panel-head">
          <div>
            <h3>One-click demo scenarios</h3>
            <p>Each scenario is evaluated by the FastAPI backend.</p>
          </div>
          <span className="tag">{scenarios.length} SCENARIOS</span>
        </div>
        <div className="scenario-grid">
          {scenarios.map((scenario, index) => (
            <button
              className="scenario"
              key={scenario.name}
              disabled={busy}
              onClick={() =>
                void run({
                  agent_id: scenario.agent,
                  action_type: scenario.action_type,
                  resource: scenario.resource,
                  description: scenario.description,
                })
              }
            >
              <span className={`scenario-num n${index}`}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>
                <b>{scenario.name}</b>
                <small>Run scenario through policy engine</small>
              </span>
              <Play size={15} />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
