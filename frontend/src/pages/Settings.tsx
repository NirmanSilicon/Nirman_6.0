import { useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import type { RiskSettings } from "../types";

export function Settings({
  settings,
  onSave,
}: {
  settings: RiskSettings;
  onSave: (settings: RiskSettings) => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  const [message, setMessage] = useState("");
  useEffect(() => setDraft(settings), [settings]);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">POLICY CONFIGURATION</div>
          <h1>Settings</h1>
          <p>
            Configure the demo risk boundaries and review system information.
          </p>
        </div>
      </div>
      <section className="panel form-panel settings-panel">
        <div className="panel-head">
          <div>
            <h3>Risk threshold configuration</h3>
            <p>Changes affect future requests until the backend restarts.</p>
          </div>
        </div>
        <label>
          ALLOW MAXIMUM SCORE
          <input
            type="number"
            min="0"
            max="98"
            value={draft.allow_max}
            onChange={(event) =>
              setDraft({ ...draft, allow_max: Number(event.target.value) })
            }
          />
        </label>
        <label>
          APPROVAL MAXIMUM SCORE
          <input
            type="number"
            min="1"
            max="100"
            value={draft.approval_max}
            onChange={(event) =>
              setDraft({ ...draft, approval_max: Number(event.target.value) })
            }
          />
        </label>
        <button
          className="primary"
          onClick={async () => {
            try {
              await onSave(draft);
              setMessage("Risk thresholds saved.");
            } catch (error) {
              setMessage(
                error instanceof Error
                  ? error.message
                  : "Unable to save settings.",
              );
            }
          }}
        >
          Save thresholds
        </button>
        {message && <p className="form-note">{message}</p>}
        <div className="resource-note">
          <TriangleAlert size={16} /> Confirmed injection, unauthorized actions,
          and inactive agents stay blocked regardless of thresholds.
        </div>
        <div className="sysinfo">
          <b>System information</b>
          <span>AgentTrust hackathon prototype · FastAPI · SQLite</span>
          <span>
            Prompt detection is rule based; no external AI model is connected.
          </span>
        </div>
      </section>
    </>
  );
}
