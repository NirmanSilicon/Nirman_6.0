import type { Agent } from "../types";
import { AgentList } from "../components/agents/AgentList";

export function Agents({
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
  return (
    <>
      <PageTitle
        title="AI Agents"
        description="Manage registered agent identities, permissions, and status."
      />
      <AgentList
        agents={agents}
        search={search}
        onToggle={onToggle}
        onRegister={onRegister}
      />
    </>
  );
}
function PageTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">IDENTITY & ACCESS</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}
