import type { SecurityDecision } from "../types";
import { ApprovalCenter } from "../components/approvals/ApprovalCenter";

export function Approvals({
  items,
  onResolve,
}: {
  items: SecurityDecision[];
  onResolve: (id: string, approved: boolean) => Promise<void>;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">ADMINISTRATOR REVIEW</div>
          <h1>Approval Center</h1>
          <p>
            Review elevated-risk authorized actions. Malicious or unauthorized
            requests cannot be approved.
          </p>
        </div>
      </div>
      <ApprovalCenter items={items} onResolve={onResolve} />
    </>
  );
}
