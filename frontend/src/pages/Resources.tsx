import type { Resource } from "../types";
import { ProtectedResources } from "../components/resources/ProtectedResources";

export function Resources({ resources }: { resources: Resource[] }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">RESOURCE CONTROL</div>
          <h1>Protected Resources</h1>
          <p>
            Simulated resources that can only be reached after policy approval.
          </p>
        </div>
      </div>
      <ProtectedResources resources={resources} />
    </>
  );
}
