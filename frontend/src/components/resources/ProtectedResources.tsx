import { Database, LockKeyhole, Shield } from "lucide-react";
import type { Resource } from "../../types";

export function ProtectedResources({ resources }: { resources: Resource[] }) {
  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <div>
          <h3>Protected resources</h3>
          <p>Demo resources guarded by the policy engine</p>
        </div>
        <span className="tag">SIMULATED</span>
      </div>
      <div className="resource-grid">
        {resources.map((resource) => (
          <article className="resource-card" key={resource.name}>
            <div className="resource-icon">
              <Database size={18} />
            </div>
            <div>
              <b>{resource.name}</b>
              <small>
                {resource.type} · {resource.sensitivity} sensitivity
              </small>
            </div>
            <span className="locked">
              <LockKeyhole size={14} /> GATED
            </span>
          </article>
        ))}
      </div>
      <div className="resource-note">
        <Shield size={16} /> No real files, databases, or external services are
        connected.
      </div>
    </section>
  );
}
