import { useState } from "react";
import type { Agent } from "../../types";
import { AgentDetails } from "./AgentDetails";

export function AgentList({
  agents,
  search,
  onToggle,
  onRegister,
}: {
  agents: Agent[];
  search: string;
  onToggle: (id: string) => Promise<void>;
  onRegister: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Agent | null>(null);
  return (
    <>
      <section className="panel table-panel">
        <div className="panel-head">
          <div>
            <h3>Registered agents</h3>
            <p>Manage identities, permissions, and status</p>
          </div>
          <form
            className="inline-form"
            onSubmit={async (event) => {
              event.preventDefault();
              if (name.trim()) {
                await onRegister(name.trim());
                setName("");
              }
            }}
          >
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="New agent name"
            />
            <button className="primary" type="submit">
              Register agent
            </button>
          </form>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>AGENT</th>
                <th>TYPE</th>
                <th>STATUS</th>
                <th>PERMISSIONS</th>
                <th>REQUESTS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {agents
                .filter((agent) =>
                  JSON.stringify(agent)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                )
                .map((agent) => (
                  <tr key={agent.id}>
                    <td>
                      <b>{agent.name}</b>
                      <small className="cell-sub">{agent.id}</small>
                    </td>
                    <td>{agent.type}</td>
                    <td>
                      <span
                        className={`status ${agent.active ? "s-allow" : "s-block"}`}
                      >
                        {agent.active ? "ACTIVE" : "DISABLED"}
                      </span>
                    </td>
                    <td>
                      {agent.permissions.map((permission) => (
                        <span className="perm" key={permission}>
                          {permission}
                        </span>
                      ))}
                    </td>
                    <td>{agent.requests}</td>
                    <td>
                      <button
                        className="tiny-btn"
                        onClick={() => setSelected(agent)}
                      >
                        Details
                      </button>{" "}
                      <button
                        className="tiny-btn"
                        onClick={() => void onToggle(agent.id)}
                      >
                        {agent.active ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <AgentDetails
          agent={agents.find((agent) => agent.id === selected.id) || selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
