import React, { useMemo, useState } from "react";
import type { DocumentDescriptor, SlotStatusSummary } from "../../shared/types.ts";

export interface DocumentNavProps {
  documents: DocumentDescriptor[];
  activeDocumentId: string | null;
  onSelectDocument: (doc: DocumentDescriptor) => void;
  findingCountsByDocument?: Record<
    string,
    { pass: number; fail: number; warn: number }
  >;
  slotStatuses?: SlotStatusSummary[];
  isAuditing?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatSlotState(state: string): { label: string; className: string } {
  const upper = state.toUpperCase();
  if (upper === "SATISFIED" || upper === "PASS" || upper === "VALID") {
    return { label: state, className: "pass" };
  }
  if (upper === "REVIEW" || upper === "MANUAL_REVIEW" || upper === "WRONG_DOCUMENT_TYPE") {
    return { label: state, className: "review" };
  }
  if (upper === "WARN") {
    return { label: state, className: "warn" };
  }
  if (upper === "OPTIONAL_ABSENT") {
    return { label: "Optional", className: "optional" };
  }
  return { label: state, className: "missing" };
}

export const DocumentNav: React.FC<DocumentNavProps> = ({
  documents,
  activeDocumentId,
  onSelectDocument,
  findingCountsByDocument = {},
  slotStatuses = [],
  isAuditing = false
}) => {
  const [docQuery, setDocQuery] = useState<string>("");

  const filteredDocuments = useMemo(() => {
    const q = docQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (doc) =>
        doc.name.toLowerCase().includes(q) ||
        doc.fileType.toLowerCase().includes(q)
    );
  }, [documents, docQuery]);

  const requiredSlots = slotStatuses.filter((s) => s.required);
  const satisfiedRequired = requiredSlots.filter((s) => s.satisfied).length;

  return (
    <aside className="document-nav-panel" aria-label="Audit documents navigation">
      <div className="panel-header">
        <div className="panel-title-group">
          <h3 className="panel-title">Packet Documents</h3>
          <span className="panel-subtitle">Staged local files</span>
        </div>
        <span className="badge count-badge">{documents.length}</span>
      </div>

      {documents.length > 0 && (
        <div className="doc-nav-search-wrap">
          <input
            type="search"
            className="doc-nav-search"
            placeholder="Filter documents..."
            value={docQuery}
            onChange={(e) => setDocQuery(e.target.value)}
            aria-label="Filter staged documents"
          />
        </div>
      )}

      <div className="document-list">
        {documents.length === 0 ? (
          <div className="empty-state doc-empty-state">
            <div className="empty-icon" aria-hidden="true">DOC</div>
            <p className="empty-title">No documents staged</p>
            <p className="empty-hint">
              Use <strong>+ Add Documents</strong> in the left rail to stage PDF or image files locally.
            </p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="empty-state">
            <p className="empty-hint">No staged files match &ldquo;{docQuery}&rdquo;.</p>
          </div>
        ) : (
          filteredDocuments.map((doc) => {
            const isActive = doc.id === activeDocumentId;
            const counts = findingCountsByDocument[doc.name] || {
              pass: 0,
              fail: 0,
              warn: 0
            };

            return (
              <button
                key={doc.id}
                type="button"
                className={`document-card ${isActive ? "active" : ""}`}
                onClick={() => onSelectDocument(doc)}
                disabled={isAuditing}
                aria-current={isActive ? "true" : undefined}
                aria-label={`${doc.name}, ${doc.fileType.toUpperCase()}, ${counts.fail} issues, ${counts.warn} warnings, ${counts.pass} passes`}
              >
                <div className="document-card-header">
                  <span className={`doc-type-chip type-${doc.fileType.toLowerCase()}`}>
                    {doc.fileType.toUpperCase()}
                  </span>
                  <span className="doc-name" title={doc.name}>
                    {doc.name}
                  </span>
                </div>

                <div className="document-card-meta">
                  <span className="doc-size">{formatBytes(doc.size)}</span>
                  {isActive && <span className="doc-active-pill">Inspecting</span>}
                </div>

                {(counts.fail > 0 || counts.warn > 0 || counts.pass > 0) && (
                  <div className="document-finding-indicators">
                    {counts.fail > 0 && (
                      <span className="badge badge-fail" title={`${counts.fail} issue(s)`}>
                        {counts.fail} FAIL
                      </span>
                    )}
                    {counts.warn > 0 && (
                      <span className="badge badge-warn" title={`${counts.warn} warning(s)`}>
                        {counts.warn} WARN
                      </span>
                    )}
                    {counts.pass > 0 && (
                      <span className="badge badge-pass" title={`${counts.pass} passed`}>
                        {counts.pass} PASS
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      {slotStatuses.length > 0 && (
        <div className="slot-checklist-section" aria-label="Scheme document slots">
          <div className="panel-header slot-section-header">
            <div className="panel-title-group">
              <h4 className="panel-title">Scheme Slots</h4>
              {requiredSlots.length > 0 && (
                <span className="panel-subtitle">
                  {satisfiedRequired}/{requiredSlots.length} required ready
                </span>
              )}
            </div>
            <span className="badge count-badge">{slotStatuses.length}</span>
          </div>
          <ul className="slot-checklist">
            {slotStatuses.map((slot) => {
              const stateMeta = formatSlotState(slot.state);
              return (
                <li
                  key={slot.slot_id}
                  className={`slot-item slot-state-${slot.state.toLowerCase()} slot-tone-${stateMeta.className}`}
                >
                  <div className="slot-item-header">
                    <span className="slot-name">{slot.display_name}</span>
                    <span className={`badge ${slot.required ? "badge-required" : "badge-optional"}`}>
                      {slot.required ? "Required" : "Optional"}
                    </span>
                  </div>
                  <div className="slot-item-meta">
                    <span className={`badge slot-state-badge tone-${stateMeta.className}`}>
                      {stateMeta.label}
                    </span>
                    {slot.assigned_document && (
                      <span className="slot-assigned-doc" title={slot.assigned_document}>
                        {slot.assigned_document}
                      </span>
                    )}
                  </div>
                  {slot.reason && <p className="slot-reason">{slot.reason}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </aside>
  );
};
