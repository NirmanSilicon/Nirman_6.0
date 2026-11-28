import React, { useState } from "react";
import { filterFindings } from "../../shared/evidence.ts";
import type {
  NormalizedEvidenceItem,
  RedactedFinding
} from "../../shared/types.ts";
import {
  IconCheckCircle,
  IconAlertTriangle,
  IconXCircle,
  IconSearch,
  IconEye,
  IconReplace,
  IconScale,
  IconInfo,
  IconDocument,
  IconLock
} from "./Icons.tsx";

export interface OcrCorrectionEntry {
  documentId: string;
  fieldName: string;
  pageNumber: number | null;
  originalOcrValue: string;
  correctedValue: string;
  reason: string;
  correctedAt: string;
  source: "HUMAN_CORRECTION";
}

export interface FindingPanelProps {
  findings: RedactedFinding[];
  evidenceItems: NormalizedEvidenceItem[];
  selectedRuleId: string | null;
  onSelectFinding: (ruleId: string) => void;
  onInspectEvidence: (evidence: NormalizedEvidenceItem) => void;
  onReplaceDocumentByName?: (documentName: string) => void;
  onSelectDocumentByName?: (documentName: string) => void;
  previousScore?: number | null;
  currentScore?: number | null;
  ocrCorrections?: Record<string, OcrCorrectionEntry>;
  onSaveOcrCorrection?: (correction: OcrCorrectionEntry) => void;
}

function getStatusPresentation(status: string): {
  label: string;
  icon: React.ReactNode;
  className: string;
  badgeStyle?: React.CSSProperties;
} {
  switch (status.toUpperCase()) {
    case "PASS":
      return {
        label: "PASS",
        icon: <IconCheckCircle size={13} className="status-svg-pass" />,
        className: "pass"
      };
    case "WARN":
      return {
        label: "WARN",
        icon: <IconAlertTriangle size={13} className="status-svg-warn" />,
        className: "warn"
      };
    case "UNCERTAIN":
      return {
        label: "UNCERTAIN",
        icon: <IconAlertTriangle size={13} className="status-svg-warn" />,
        className: "warn",
        badgeStyle: {
          backgroundColor: "var(--tone-warn-bg)",
          color: "var(--tone-warn-text)",
          border: "1px solid var(--tone-warn-border)"
        }
      };
    case "REVIEW":
    case "MANUAL_REVIEW":
      return {
        label: "REVIEW",
        icon: <IconInfo size={13} className="status-svg-review" />,
        className: "review"
      };
    case "NOT_APPLICABLE":
      return {
        label: "NOT_APPLICABLE",
        icon: <IconInfo size={13} />,
        className: "not-applicable",
        badgeStyle: {
          backgroundColor: "var(--bg-surface-soft)",
          color: "var(--text-muted)",
          border: "1px solid var(--rule-subtle)"
        }
      };
    case "MISSING":
      return {
        label: "MISSING",
        icon: <IconXCircle size={13} className="status-svg-fail" />,
        className: "fail"
      };
    case "FAIL":
    default:
      return {
        label: "FAIL",
        icon: <IconXCircle size={13} className="status-svg-fail" />,
        className: "fail"
      };
  }
}

function getReviewGuidance(reasonCode?: string): string {
  if (!reasonCode) {
    return "Automated pre-flight check conservatively abstained from auto-approval. Please inspect the physical document to verify statutory compliance.";
  }
  const code = reasonCode.toUpperCase();
  if (code.includes("POOR_SCAN") || code.includes("UNREADABLE") || code.includes("CONFIDENCE")) {
    return "Scan resolution, contrast, or orientation degraded OCR legibility below safe certainty thresholds. Inspect the original physical document.";
  }
  if (code.includes("AMBIGUOUS") || code.includes("MULTIPLE") || code.includes("CONFLICT")) {
    return "Multiple candidate values or dates detected on the page. Human clerical judgment is required to verify the statutory value.";
  }
  if (code.includes("NAME") || code.includes("VARIATION") || code.includes("INITIAL")) {
    return "Minor name variation detected across records (e.g. abbreviations or spelling variation). Verify applicant identity manually.";
  }
  if (code.includes("EXPIRED") || code.includes("VALIDITY") || code.includes("GRACE")) {
    return "Document validity is nearing boundary conditions or requires renewal verification. Verify active validity status.";
  }
  return `Conservative pre-flight check triggered under reason '${reasonCode}'. Verify evidence details manually before portal submission.`;
}

export const FindingPanel: React.FC<FindingPanelProps> = ({
  findings,
  evidenceItems,
  selectedRuleId,
  onSelectFinding,
  onInspectEvidence,
  onReplaceDocumentByName,
  onSelectDocumentByName,
  previousScore,
  currentScore,
  ocrCorrections,
  onSaveOcrCorrection
}) => {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"severity" | "rule_id" | "status">("severity");
  const [localCorrections, setLocalCorrections] = useState<Record<string, OcrCorrectionEntry>>({});
  const [editingEvidenceId, setEditingEvidenceId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState<string>("");
  const [draftReason, setDraftReason] = useState<string>("");
  const [draftError, setDraftError] = useState<string>("");

  const mergedCorrections = { ...localCorrections, ...(ocrCorrections || {}) };

  const startCorrectionEdit = (ev: NormalizedEvidenceItem) => {
    const existing = mergedCorrections[ev.id];
    setEditingEvidenceId(ev.id);
    setDraftValue(existing ? existing.correctedValue : ev.rawSnippet || "");
    setDraftReason(existing ? existing.reason : "");
    setDraftError("");
  };

  const handleSaveCorrection = (ev: NormalizedEvidenceItem, finding: RedactedFinding) => {
    const trimmedValue = draftValue.trim();
    const trimmedReason = draftReason.trim();
    if (!trimmedValue) {
      setDraftError("Corrected value cannot be empty.");
      return;
    }
    if (!trimmedReason) {
      setDraftError("Please enter a reason for the human correction.");
      return;
    }
    const entry: OcrCorrectionEntry = {
      documentId: ev.fileName || ev.documentType || "unknown_document",
      fieldName: ev.extractedField || finding.field,
      pageNumber: ev.pageNumber,
      originalOcrValue: ev.rawSnippet || "",
      correctedValue: trimmedValue,
      reason: trimmedReason,
      correctedAt: new Date().toISOString(),
      source: "HUMAN_CORRECTION"
    };
    setLocalCorrections((prev) => ({ ...prev, [ev.id]: entry }));
    if (onSaveOcrCorrection) {
      onSaveOcrCorrection(entry);
    }
    setEditingEvidenceId(null);
    setDraftError("");
  };

  // Summary counts
  const counts = {
    all: findings.length,
    fail: findings.filter((f) => f.status === "FAIL" || f.status === "MISSING").length,
    warn: findings.filter((f) => f.status === "WARN").length,
    uncertain: findings.filter((f) => f.status.toUpperCase() === "UNCERTAIN").length,
    review: findings.filter((f) => f.status === "REVIEW" || f.status === "MANUAL_REVIEW").length,
    pass: findings.filter((f) => f.status === "PASS").length,
    notApplicable: findings.filter((f) => f.status.toUpperCase() === "NOT_APPLICABLE").length
  };

  const filteredFindings = filterFindings(findings, {
    status: statusFilter,
    searchQuery,
    sortBy
  });

  return (
    <section className="finding-panel" role="region" aria-label="Audit findings and explainability">
      <div className="panel-header">
        <div className="panel-header-title-group">
          <IconScale size={16} className="panel-header-icon" />
          <h3 className="panel-title">Findings & Explainability</h3>
        </div>
        <span className="badge count-badge">{findings.length} Total</span>
      </div>

      {/* Comparison Delta Banner when Re-Audited */}
      {previousScore !== undefined && previousScore !== null && currentScore !== undefined && currentScore !== null && (
        <div className="score-delta-banner" role="status">
          <IconCheckCircle size={14} className="text-teal" />
          <span>
            <strong>Re-Audit Comparison:</strong> Readiness score {previousScore !== currentScore ? (
              <>
                changed from <strong>{previousScore}/100</strong> to <strong>{currentScore}/100</strong>{" "}
                <span className={currentScore > previousScore ? "text-teal font-semibold" : "text-amber font-semibold"}>
                  ({currentScore > previousScore ? "▲ +" : "▼ "}{currentScore - previousScore} pts)
                </span>
              </>
            ) : (
              <>confirmed stable at <strong>{currentScore}/100</strong> across replacement</>
            )}
          </span>
        </div>
      )}

      {/* Filter and Search Controls (Scrollable Rectangular Strip) */}
      <div className="finding-controls">
        <div className="scrollable-filter-strip" role="tablist" aria-label="Filter findings by status">
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "ALL"}
            className={`filter-rect ${statusFilter === "ALL" ? "active" : ""}`}
            onClick={() => setStatusFilter("ALL")}
          >
            All ({counts.all})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "FAIL"}
            className={`filter-rect fail ${statusFilter === "FAIL" ? "active" : ""}`}
            onClick={() => setStatusFilter("FAIL")}
          >
            <IconXCircle size={12} />
            Fail ({counts.fail})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "WARN"}
            className={`filter-rect warn ${statusFilter === "WARN" ? "active" : ""}`}
            onClick={() => setStatusFilter("WARN")}
          >
            <IconAlertTriangle size={12} />
            Warn ({counts.warn})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "REVIEW" || statusFilter === "MANUAL_REVIEW"}
            className={`filter-rect review ${statusFilter === "REVIEW" || statusFilter === "MANUAL_REVIEW" ? "active" : ""}`}
            onClick={() => setStatusFilter("REVIEW")}
          >
            <IconInfo size={12} />
            Review ({counts.review})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "UNCERTAIN"}
            className={`filter-rect warn ${statusFilter === "UNCERTAIN" ? "active" : ""}`}
            onClick={() => setStatusFilter("UNCERTAIN")}
          >
            <IconAlertTriangle size={12} />
            Uncertain ({counts.uncertain})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "PASS"}
            className={`filter-rect pass ${statusFilter === "PASS" ? "active" : ""}`}
            onClick={() => setStatusFilter("PASS")}
          >
            <IconCheckCircle size={12} />
            Pass ({counts.pass})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "NOT_APPLICABLE"}
            className={`filter-rect ${statusFilter === "NOT_APPLICABLE" ? "active" : ""}`}
            onClick={() => setStatusFilter("NOT_APPLICABLE")}
          >
            N/A ({counts.notApplicable})
          </button>
          {(statusFilter !== "ALL" || searchQuery) && (
            <button
              type="button"
              className="filter-rect"
              onClick={() => {
                setStatusFilter("ALL");
                setSearchQuery("");
              }}
            >
              Reset
            </button>
          )}
        </div>

        <div className="finding-search-row">
          <div className="search-input-wrapper">
            <IconSearch size={14} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search findings, fields, or documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search findings"
            />
          </div>

          <select
            className="sort-dropdown"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            aria-label="Sort findings"
          >
            <option value="severity">Sort by Severity</option>
            <option value="rule_id">Sort by Rule ID</option>
            <option value="status">Sort by Status</option>
          </select>
        </div>
      </div>

      {/* Findings List */}
      <div className="finding-list" role="feed">
        {filteredFindings.length === 0 ? (
          <div className="empty-state">
            <p>
              {findings.length === 0
                ? "Run pre-flight audit to generate deterministic compliance findings."
                : "No findings match the current filter and search query."}
            </p>
          </div>
        ) : (
          filteredFindings.map((finding) => {
            const isSelected = finding.rule_id === selectedRuleId;
            const presentation = getStatusPresentation(finding.status);
            const isReviewState =
              finding.status === "REVIEW" || finding.status === "MANUAL_REVIEW";
            const isUncertainState = finding.status.toUpperCase() === "UNCERTAIN";
            const guidance =
              isReviewState || isUncertainState
                ? getReviewGuidance(finding.reason_code)
                : null;

            // Find matching evidence items for this rule
            const ruleEvidence = evidenceItems.filter(
              (item) => item.ruleId === finding.rule_id
            );

            return (
              <article
                key={finding.rule_id}
                id={`finding-${finding.rule_id}`}
                className={`finding-card ${presentation.className} ${
                  isSelected ? "selected" : ""
                }`}
                onClick={() => onSelectFinding(finding.rule_id)}
                tabIndex={0}
                role="article"
                aria-label={`Rule ${finding.rule_id}: ${finding.rule_name}, Status: ${presentation.label}`}
              >
                <div className="finding-header">
                  <div className="finding-title-group">
                    <span className="finding-rule-id">{finding.rule_id}</span>
                    <h4 className="finding-rule-name">{finding.rule_name}</h4>
                  </div>
                  <div className="finding-badges">
                    <span
                      className={`status-badge ${presentation.className}`}
                      style={presentation.badgeStyle}
                    >
                      {presentation.icon}
                      {presentation.label}
                    </span>
                    {finding.penalty > 0 && (
                      <span className="penalty-badge" title="Score deduction">
                        -{finding.penalty} pts
                      </span>
                    )}
                  </div>
                </div>

                {finding.message && (
                  <p className="finding-message">{finding.message}</p>
                )}

                {/* Clerical Review / Uncertain Evidence Guidance */}
                {guidance && (
                  <div className="review-guidance-box">
                    <div className="guidance-header">
                      <IconInfo size={14} className="text-amber" />
                      <strong>
                        {isUncertainState
                          ? "Uncertain Evidence (Not an Automatic Failure):"
                          : "Conservative Pre-Flight Abstention:"}
                      </strong>
                    </div>
                    <p className="guidance-text">{guidance}</p>
                    {finding.reason_code && (
                      <span className="reason-code-tag">
                        Rule {finding.rule_id} · Reason: {finding.reason_code}
                      </span>
                    )}
                  </div>
                )}

                {/* Remediation Advice */}
                {finding.remediation && (
                  <div className="remediation-box">
                    <strong className="remediation-label">Recommended Remediation:</strong>
                    <p className="remediation-text">{finding.remediation}</p>
                  </div>
                )}

                {/* Documents Involved (Clickable) */}
                {finding.documents_involved && finding.documents_involved.length > 0 && (
                  <div className="documents-involved-row">
                    <span className="meta-label">Documents:</span>
                    <div className="doc-tags">
                      {finding.documents_involved.map((docName, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="doc-tag-btn"
                          title={`Click to view '${docName}' in evidence viewer`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onSelectDocumentByName) {
                              onSelectDocumentByName(docName);
                            }
                          }}
                        >
                          <IconDocument size={11} />
                          {docName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Statutory Reference */}
                {finding.statutory_reference && (
                  <div className="statutory-ref-row">
                    <span className="meta-label">Statutory Basis:</span>
                    <span className="statutory-ref-text">
                      {finding.statutory_reference}
                    </span>
                  </div>
                )}

                {/* Evidence Items Provenance */}
                {ruleEvidence.length > 0 && (
                  <div className="evidence-section">
                    <span className="evidence-section-title">
                      Verified Evidence Anchors ({ruleEvidence.length}):
                    </span>
                    <div className="evidence-items-list">
                      {ruleEvidence.map((ev) => {
                        const correction = mergedCorrections[ev.id];
                        const isEditing = editingEvidenceId === ev.id;
                        const regionLabel = ev.boundingBox
                          ? `[${ev.boundingBox.map((n) => Math.round(n)).join(", ")}]`
                          : "Unavailable";

                        return (
                          <div
                            key={ev.id}
                            className={`evidence-item ${ev.hasProvenance && ev.pageNumber !== null ? "clickable" : "unlocated"}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (ev.hasProvenance && ev.pageNumber !== null && ev.pageNumber > 0) {
                                onInspectEvidence(ev);
                              }
                            }}
                          >
                            <div className="evidence-meta">
                              <span className="evidence-doc">
                                {ev.fileName || ev.documentType}{" "}
                                {ev.pageNumber !== null && ev.pageNumber > 0
                                  ? `(p. ${ev.pageNumber})`
                                  : "(Page unavailable)"}
                              </span>
                              <span className="evidence-method">
                                {ev.extractionMethod === "TESSERACT_OCR" ? "OCR Engine" : ev.extractionMethod === "NONE" ? "Unlocated" : "Vector Extraction"}
                                {ev.ocrConfidence !== null
                                  ? ` · ${(ev.ocrConfidence * 100).toFixed(0)}% OCR conf`
                                  : " · OCR conf N/A"}
                              </span>
                            </div>

                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "8px",
                                fontSize: "0.75rem",
                                color: "var(--text-muted)",
                                marginBottom: "6px"
                              }}
                            >
                              <span>Field: <strong>{ev.extractedField || finding.field}</strong></span>
                              <span>Page: <strong>{ev.pageNumber ?? "Unavailable"}</strong></span>
                              <span>Region: <strong>{regionLabel}</strong></span>
                              <span>Rule: <strong>{finding.rule_id}</strong>{finding.reason_code ? ` (${finding.reason_code})` : ""}</span>
                            </div>

                            <div className="evidence-snippet">
                              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "2px" }}>
                                Original OCR value:
                              </div>
                              {ev.rawSnippet.includes("[REDACTED") ? (
                                <div className="redacted-privacy-pill" title="Private applicant details are protected by zero-PII local redaction">
                                  <IconLock size={12} className="text-teal" />
                                  <span>Confidential identity token (masked for privacy)</span>
                                </div>
                              ) : ev.rawSnippet ? (
                                <code>{ev.rawSnippet}</code>
                              ) : (
                                <span className="text-muted">No text snippet available for this finding.</span>
                              )}
                            </div>

                            {correction && (
                              <div
                                style={{
                                  marginTop: "6px",
                                  padding: "6px 8px",
                                  backgroundColor: "var(--tone-pass-bg)",
                                  border: "1px solid var(--tone-pass-border)",
                                  borderRadius: "var(--radius-sm)",
                                  fontSize: "0.78rem"
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                                  <strong style={{ color: "var(--tone-pass-text)" }}>
                                    Manually Corrected ({correction.source})
                                  </strong>
                                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                                    {correction.correctedAt}
                                  </span>
                                </div>
                                <div style={{ marginTop: "3px" }}>
                                  Corrected value: <code>{correction.correctedValue}</code>
                                </div>
                                <div style={{ marginTop: "2px", color: "var(--text-secondary)" }}>
                                  Reason: {correction.reason}
                                </div>
                              </div>
                            )}

                            {isEditing && (
                              <div
                                style={{
                                  marginTop: "8px",
                                  padding: "8px",
                                  backgroundColor: "var(--bg-surface-elevated)",
                                  border: "1px solid var(--rule-strong)",
                                  borderRadius: "var(--radius-sm)",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "6px"
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <label style={{ fontSize: "0.74rem", fontWeight: 600 }}>
                                  Human-assisted OCR correction (original OCR value preserved)
                                </label>
                                <input
                                  type="text"
                                  className="search-input"
                                  style={{ padding: "5px 8px", fontSize: "0.8rem" }}
                                  value={draftValue}
                                  onChange={(e) => setDraftValue(e.target.value)}
                                  placeholder="Enter corrected value"
                                  aria-label="Corrected OCR value"
                                />
                                <input
                                  type="text"
                                  className="search-input"
                                  style={{ padding: "5px 8px", fontSize: "0.8rem" }}
                                  value={draftReason}
                                  onChange={(e) => setDraftReason(e.target.value)}
                                  placeholder="Reason for correction (e.g. faint ink, smudge)"
                                  aria-label="Correction reason"
                                />
                                {draftError && (
                                  <span style={{ fontSize: "0.72rem", color: "var(--tone-fail-text)" }}>
                                    {draftError}
                                  </span>
                                )}
                                <div style={{ display: "flex", gap: "6px" }}>
                                  <button
                                    type="button"
                                    className="btn-inspect-evidence"
                                    onClick={() => handleSaveCorrection(ev, finding)}
                                  >
                                    Save Correction
                                  </button>
                                  <button
                                    type="button"
                                    className="filter-rect"
                                    style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                                    onClick={() => {
                                      setEditingEvidenceId(null);
                                      setDraftError("");
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="evidence-action-row" style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                              {ev.hasProvenance && ev.pageNumber !== null && ev.pageNumber > 0 ? (
                                <button
                                  type="button"
                                  className="btn-inspect-evidence"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onInspectEvidence(ev);
                                  }}
                                >
                                  <IconEye size={12} />
                                  Highlight in Document
                                </button>
                              ) : (
                                <span className="text-muted" style={{ fontSize: "0.72rem" }}>
                                  Page location unavailable
                                </span>
                              )}

                              {!isEditing && (
                                <button
                                  type="button"
                                  className="filter-rect"
                                  style={{ padding: "3px 8px", fontSize: "0.72rem" }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    startCorrectionEdit(ev);
                                  }}
                                >
                                  {correction ? "Edit OCR Correction" : "Correct OCR Value"}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Action Row on Card */}
                {onReplaceDocumentByName && finding.documents_involved && finding.documents_involved.length > 0 && (
                  <div className="finding-card-actions">
                    <button
                      type="button"
                      className="btn-replace-doc-quick"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReplaceDocumentByName(finding.documents_involved[0]);
                      }}
                      title={`Replace document '${finding.documents_involved[0]}' to resolve this finding`}
                    >
                      <IconReplace size={12} />
                      Replace {finding.documents_involved[0]}
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};
