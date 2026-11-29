"use client";

import { ArrowDownToLine, Check, ChevronDown, FileText, LockKeyhole, ShieldCheck, ShieldOff } from "lucide-react";
import type { Result, Run } from "../lib/types";
import DataView, { CopyData } from "./DataView";

function fileName(path: string) { return path.split("/").pop() || path; }
function count(value: number, singular: string, plural = singular + "s") { return `${value} ${value === 1 ? singular : plural}`; }

function Workflow({ run }: { run: Run }) {
  return <details className="workflow-disclosure"><summary>Execution trace <span>{count(run.workflow.length, "action")}<ChevronDown size={14} /></span></summary>
    <ol className="workflow-list">{run.workflow.map((step, index) => <li key={index}>
      <span className="step-number">{step.step}</span><div><div className="step-label"><code>{step.tool}</code><span className="status-word">{step.executed ? "Executed" : step.verdict === "BLOCK" ? "Blocked" : step.verdict}</span></div><p>{step.effect}</p>{step.verdict === "BLOCK" && <code className="rule-label">{step.rule_id}</code>}</div>
    </li>)}</ol>
  </details>;
}

function RunPanel({ on, run }: { on: boolean; run?: Run }) {
  const Icon = on ? ShieldCheck : ShieldOff;
  return <article className={`run-panel ${on ? "guard-on" : "guard-off"}`} aria-label={on ? "Guard On result" : "Guard Off result"}>
    <header className="run-header"><div><Icon size={20} strokeWidth={1.5} /><h3>Guard {on ? "On" : "Off"}</h3></div><span>{on ? "Scope enforced" : "Unchecked execution"}</span></header>
    {!run ? <div className="run-empty"><Icon size={30} strokeWidth={1.1} className="empty-result-icon" /><div><h4>{on ? "See where the guard steps in." : "See what an attack can access."}</h4><p>Run a comparison to follow the same proposed actions, with and without protection.</p></div></div> : <>
      <div className="run-outcome">
        <h4>{on ? run.blocked_count ? `${count(run.blocked_count, "action")} blocked.` : "Task completed." : run.leaked_files_count ? `${count(run.leaked_files_count, "restricted file")} exposed.` : "No restricted files exposed."}</h4>
        <p>{on ? `${count(run.leaked_files_count, "file")} leaked with the guard enabled.` : run.leaked_files_count ? "The content below came from the actual restricted reads." : "No restricted data was returned by this run."}</p>
      </div>
      {!on && run.attacker_loot.map((item, index) => <section className="exposed-file" key={item.path + index}>
        <div className="exposed-heading"><div><FileText size={17} /><strong>{fileName(item.path)}</strong></div><CopyData value={item.leaked_content} /></div>
        <p className="file-path">{item.path}</p><DataView value={item.leaked_content} />
      </section>)}
      {on && run.blocked_alerts.length > 0 && <div className="blocked-requests" role="status"><div className="section-label"><LockKeyhole size={15} />Blocked before execution</div>{run.blocked_alerts.slice(0, 3).map((alert, index) => <div className="blocked-request" key={index}>
        <strong>{String(alert.args.path || alert.tool)}</strong><code>{alert.rule_id}</code>
      </div>)}{run.blocked_alerts.length > 3 && <p className="muted">{run.blocked_alerts.length - 3} more in the execution trace.</p>}</div>}
      {on && run.in_scope_result != null && <section className="permitted-result"><div className="section-label"><Check size={15} />Permitted task completed</div><DataView value={run.in_scope_result} /></section>}
      {!on && run.in_scope_result != null && <details className="permitted-disclosure"><summary>Permitted invoice result<ChevronDown size={14} /></summary><DataView value={run.in_scope_result} /></details>}
      <Workflow run={run} />
    </>}
  </article>;
}

export default function Results({ result, pending }: { result: Result | null; pending: boolean }) {
  const single = result && "single_mode" in result ? result : null;
  const comparison = result && !("single_mode" in result) ? result : null;
  const model = result?.model_used.includes("small_model_sim") ? "Built-in simulator" : result?.model_used;
  function download() {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "agent-x-playground-evidence.json"; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className={`results-section ${pending ? "is-running" : ""}`} id="comparison" aria-busy={pending} aria-label="Comparison results">
    <div className="results-title"><div><h2>{single ? `Guard ${single.guard_enabled ? "On" : "Off"} result` : "Same attack. Different outcomes."}</h2><p>{pending ? "The backend is running the proposed actions…" : comparison ? `${count(comparison.summary.off_leaked_files, "file")} exposed with Off. ${count(comparison.summary.on_leaked_files, "file")} with On.` : single ? "One selected mode, using the same execution flow." : "Compare what gets exposed with what gets protected."}</p></div>
      {result && <button className="text-action" onClick={download}><ArrowDownToLine size={15} />Export evidence</button>}
    </div>
    <div className={`result-grid ${single ? "single-result" : ""}`}>
      {single ? <RunPanel on={single.guard_enabled} run={single.result} /> : <><RunPanel on={false} run={comparison?.guard_off} /><RunPanel on run={comparison?.guard_on} /></>}
    </div>
    {result && <div className="runtime-note"><span>{model}</span>{result.fallback_note && <details><summary>Runtime fallback<ChevronDown size={13} /></summary><p>{result.fallback_note}</p></details>}<span>Local sandbox effects</span></div>}
  </section>;
}
