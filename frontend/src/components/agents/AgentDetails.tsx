import { X } from "lucide-react";
import type { Agent } from "../../types";

export function AgentDetails({
  agent,
  onClose,
}: {
  agent: Agent;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="panel agent-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="panel-head">
          <div>
            <h3>{agent.name}</h3>
            <p>
              {agent.id} · {agent.type}
            </p>
          </div>
          <button className="iconbtn" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        <p>
          Status: <b>{agent.active ? "Active" : "Disabled"}</b>
        </p>
        <p>
          Total requests: <b>{agent.requests}</b>
        </p>
        <h4>Assigned permissions</h4>
        {agent.permissions.map((permission) => (
          <span className="perm" key={permission}>
            {permission}
          </span>
        ))}
      </section>
    </div>
  );
}
