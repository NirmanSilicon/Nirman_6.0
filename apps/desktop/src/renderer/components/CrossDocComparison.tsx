import React, { useMemo, useState } from "react";
import type {
  NormalizedEvidenceItem,
  RedactedAuditResult
} from "../../shared/types.ts";
import { IconCompare, IconEye, IconAlertTriangle, IconCheckCircle, IconInfo } from "./Icons.tsx";

export type ComparisonStatus =
  | "Exact match"
  | "Possible match"
  | "Discrepancy"
  | "Unable to compare"
  | "Needs human review";

export interface ComparisonRow {
  id: string;
  fieldLabel: string;
  docA: string;
  valueA: string;
  pageA: number | null;
  evidenceA?: NormalizedEvidenceItem;
  docB: string;
  valueB: string;
  pageB: number | null;
  evidenceB?: NormalizedEvidenceItem;
  status: ComparisonStatus;
  explanation: string;
  ruleId: string;
}

export interface CrossDocComparisonProps {
  auditResult: RedactedAuditResult | null;
  evidenceItems: NormalizedEvidenceItem[];
  onInspectEvidence: (evidence: NormalizedEvidenceItem) => void;
  onSelectRule: (ruleId: string) => void;
}

function deriveComparisonStatus(findingStatus: string, matchGrade?: string): ComparisonStatus {
  const s = findingStatus.toUpperCase();
  const g = (matchGrade || "").toUpperCase();
  if (s === "PASS") {
    return g.includes("FUZZY") || g.includes("SOFT") ? "Possible match" : "Exact match";
  }
  if (s === "FAIL") return "Discrepancy";
  if (s === "REVIEW" || s === "MANUAL_REVIEW") return "Needs human review";
  if (s === "WARN") return "Possible match";
  return "Unable to compare";
}

export const CrossDocComparison: React.FC<CrossDocComparisonProps> = ({
  auditResult,
  evidenceItems,
  onInspectEvidence,
  onSelectRule
}) => {
  const [activeView, setActiveView] = useState<"rules" | "versions">("rules");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [diffFilter, setDiffFilter] = useState<"ALL" | "CHANGED" | "ADDED" | "REMOVED" | "UNCHANGED">("ALL");

  const versionDocs = useMemo(() => {
    const docMap = new Map<
      string,
      {
        id: string;
        label: string;
        documentType: string;
        fields: Record<string, { value: string; page: number | null; evidence?: NormalizedEvidenceItem }>;
      }
    >();

    if (auditResult?.documents) {
      for (const doc of auditResult.documents) {
        const key = doc.document_type;
        const fields: Record<string, { value: string; page: number | null; evidence?: NormalizedEvidenceItem }> = {};
        for (const f of doc.fields || []) {
          fields[f.field] = {
            value: f.evidence_state || "EXTRACTED",
            page: f.page ?? null
          };
        }
        docMap.set(key, {
          id: key,
          label: doc.document_type.replace(/_/g, " "),
          documentType: doc.document_type,
          fields
        });
      }
    }

    for (const ev of evidenceItems) {
      const key = ev.fileName || ev.documentType;
      if (!key) continue;
      let entry = docMap.get(key);
      if (!entry) {
        entry = {
          id: key,
          label: ev.fileName ? `${ev.fileName} (${ev.documentType})` : ev.documentType,
          documentType: ev.documentType,
          fields: {}
        };
        docMap.set(key, entry);
      }
      const fieldKey = ev.extractedField || ev.field;
      if (fieldKey) {
        entry.fields[fieldKey] = {
          value: ev.rawSnippet || entry.fields[fieldKey]?.value || "Extracted",
          page: ev.pageNumber ?? entry.fields[fieldKey]?.page ?? null,
          evidence: ev
        };
      }
    }

    return Array.from(docMap.values());
  }, [auditResult, evidenceItems]);

  const [docAId, setDocAId] = useState<string>("");
  const [docBId, setDocBId] = useState<string>("");

  const resolvedDocA = useMemo(
    () => versionDocs.find((d) => d.id === docAId) || versionDocs[0] || null,
    [versionDocs, docAId]
  );
  const resolvedDocB = useMemo(
    () => versionDocs.find((d) => d.id === docBId) || versionDocs[1] || versionDocs[0] || null,
    [versionDocs, docBId]
  );

  const versionDiffRows = useMemo(() => {
    if (!resolvedDocA || !resolvedDocB) return [];
    const keys = Array.from(
      new Set([...Object.keys(resolvedDocA.fields), ...Object.keys(resolvedDocB.fields)])
    ).sort();

    return keys.map((field) => {
      const a = resolvedDocA.fields[field];
      const b = resolvedDocB.fields[field];
      let changeType: "ADDED" | "REMOVED" | "CHANGED" | "UNCHANGED";
      if (!a && b) changeType = "ADDED";
      else if (a && !b) changeType = "REMOVED";
      else if (a && b && a.value !== b.value) changeType = "CHANGED";
      else changeType = "UNCHANGED";

      return {
        field,
        changeType,
        a: a || null,
        b: b || null
      };
    });
  }, [resolvedDocA, resolvedDocB]);

  const versionDiffCounts = useMemo(() => {
    const counts = { CHANGED: 0, ADDED: 0, REMOVED: 0, UNCHANGED: 0 };
    for (const r of versionDiffRows) {
      counts[r.changeType] += 1;
    }
    return counts;
  }, [versionDiffRows]);

  const filteredVersionRows = useMemo(() => {
    if (diffFilter === "ALL") return versionDiffRows;
    return versionDiffRows.filter((r) => r.changeType === diffFilter);
  }, [versionDiffRows, diffFilter]);

  const rows = useMemo<ComparisonRow[]>(() => {
    if (!auditResult || !Array.isArray(auditResult.findings)) return [];

    return auditResult.findings
      .filter((f) => (f.documents_involved?.length || 0) >= 2 || (f.evidence?.length || 0) >= 2 || f.field.includes("CONSISTENCY") || f.field.includes("NAME") || f.field.includes("DOB") || f.field.includes("INCOME"))
      .map((f, idx) => {
        const ruleEv = evidenceItems.filter((ev) => ev.ruleId === f.rule_id);
        const evA = ruleEv[0];
        const evB = ruleEv[1];
        const docA = evA?.fileName || f.documents_involved?.[0] || "Primary Record";
        const docB = evB?.fileName || f.documents_involved?.[1] || "Secondary Record";

        return {
          id: `cmp-${f.rule_id}-${idx}`,
          fieldLabel: f.rule_name || f.field,
          docA,
          valueA: evA?.rawSnippet || "See source record",
          pageA: evA?.pageNumber ?? null,
          evidenceA: evA,
          docB,
          valueB: evB?.rawSnippet || (f.documents_involved?.length && f.documents_involved.length > 1 ? "See compared record" : "Not extracted"),
          pageB: evB?.pageNumber ?? null,
          evidenceB: evB,
          status: deriveComparisonStatus(f.status, f.match_grade),
          explanation: f.message || "Deterministic cross-document rule evaluation.",
          ruleId: f.rule_id
        };
      });
  }, [auditResult, evidenceItems]);

  const filteredRows = useMemo(() => {
    if (statusFilter === "ALL") return rows;
    return rows.filter((r) => r.status === statusFilter);
  }, [rows, statusFilter]);

  return (
    <section className="archive-panel" aria-label="Cross-Document Comparison">
      <div className="archive-panel-header">
        <div>
          <span className="archive-kicker">Cross-Document Verification</span>
          <h2 className="archive-page-title">Cross-Document Comparison</h2>
          <p className="archive-subtitle">
            Side-by-side trace of extracted values compared across applicant records. OCR similarity does not establish legal identity; discrepancies always require human review.
          </p>
        </div>
      </div>

      {!auditResult ? (
        <div className="archive-empty-card">
          <IconCompare size={28} className="text-muted" />
          <h3>Comparison Unavailable Before Verification</h3>
          <p>Run the verification audit on your staged documents to inspect cross-document comparisons with source page links.</p>
        </div>
      ) : (
        <>
          <div className="archive-filter-bar" style={{ marginBottom: "10px" }}>
            <div className="scrollable-filter-strip" role="tablist" aria-label="Comparison mode">
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "rules"}
                className={`filter-rect ${activeView === "rules" ? "active" : ""}`}
                onClick={() => setActiveView("rules")}
              >
                Cross-Document Rules ({rows.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "versions"}
                className={`filter-rect ${activeView === "versions" ? "active" : ""}`}
                onClick={() => setActiveView("versions")}
              >
                Document Version Comparison ({versionDocs.length})
              </button>
            </div>
          </div>

          {activeView === "rules" ? (
            <>
              <div className="archive-filter-bar">
                <div className="scrollable-filter-strip" role="tablist" aria-label="Filter comparisons">
                  {["ALL", "Exact match", "Possible match", "Discrepancy", "Needs human review", "Unable to compare"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === st}
                      className={`filter-rect ${statusFilter === st ? "active" : ""}`}
                      onClick={() => setStatusFilter(st)}
                    >
                      {st === "ALL" ? `All Comparisons (${rows.length})` : st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="comparison-grid">
                {filteredRows.map((row) => (
              <article key={row.id} className="comparison-card">
                <div className="comparison-card-header">
                  <div>
                    <span className="mono-id">{row.ruleId}</span>
                    <h3 className="comparison-field-title">{row.fieldLabel}</h3>
                  </div>
                  <span
                    className={`status-tag-rect ${
                      row.status === "Exact match"
                        ? "pass"
                        : row.status === "Discrepancy"
                        ? "fail"
                        : row.status === "Needs human review" || row.status === "Possible match"
                        ? "warn"
                        : "neutral"
                    }`}
                  >
                    {row.status === "Exact match" ? <IconCheckCircle size={12} /> : row.status === "Discrepancy" ? <IconAlertTriangle size={12} /> : <IconInfo size={12} />}
                    {row.status}
                  </span>
                </div>

                <div className="comparison-sides">
                  <div className="comparison-side">
                    <div className="side-label">Document A &middot; {row.docA}</div>
                    <div className="side-value">
                      {row.valueA.includes("[REDACTED") ? (
                        <span className="redacted-privacy-pill">Confidential identity token (masked for privacy)</span>
                      ) : (
                        row.valueA
                      )}
                    </div>
                    <div className="side-footer">
                      <span>{row.pageA !== null ? `Page ${row.pageA}` : "Page unavailable"}</span>
                      {row.evidenceA && row.evidenceA.hasProvenance && row.pageA !== null && (
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => onInspectEvidence(row.evidenceA!)}
                        >
                          <IconEye size={12} /> View Source
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="comparison-side">
                    <div className="side-label">Document B &middot; {row.docB}</div>
                    <div className="side-value">
                      {row.valueB.includes("[REDACTED") ? (
                        <span className="redacted-privacy-pill">Confidential identity token (masked for privacy)</span>
                      ) : (
                        row.valueB
                      )}
                    </div>
                    <div className="side-footer">
                      <span>{row.pageB !== null ? `Page ${row.pageB}` : "Page unavailable"}</span>
                      {row.evidenceB && row.evidenceB.hasProvenance && row.pageB !== null && (
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => onInspectEvidence(row.evidenceB!)}
                        >
                          <IconEye size={12} /> View Source
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="comparison-explanation">
                  <span>{row.explanation}</span>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => onSelectRule(row.ruleId)}
                  >
                    Inspect Finding
                  </button>
                </div>
              </article>
            ))}
              </div>
            </>
          ) : (
            <div>
              {versionDocs.length < 2 ? (
                <div className="archive-empty-card">
                  <IconCompare size={28} className="text-muted" />
                  <h3>Need at Least Two Documents or Versions</h3>
                  <p>Upload or stage at least two documents (or replace a document to create a new version) to compare extracted fields side-by-side.</p>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: "12px",
                      marginBottom: "14px",
                      padding: "14px",
                      backgroundColor: "var(--bg-surface)",
                      border: "1px solid var(--rule-subtle)",
                      borderRadius: "var(--radius-md, 6px)"
                    }}
                  >
                    <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "0.8125rem" }}>
                      <span className="side-label">Version / Document A (Baseline)</span>
                      <select
                        value={resolvedDocA?.id || ""}
                        onChange={(e) => setDocAId(e.target.value)}
                        style={{
                          padding: "6px 8px",
                          backgroundColor: "var(--bg-surface-elevated)",
                          color: "var(--text-main)",
                          border: "1px solid var(--rule-strong)",
                          borderRadius: "var(--radius-sm, 4px)"
                        }}
                      >
                        {versionDocs.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "0.8125rem" }}>
                      <span className="side-label">Version / Document B (Compared)</span>
                      <select
                        value={resolvedDocB?.id || ""}
                        onChange={(e) => setDocBId(e.target.value)}
                        style={{
                          padding: "6px 8px",
                          backgroundColor: "var(--bg-surface-elevated)",
                          color: "var(--text-main)",
                          border: "1px solid var(--rule-strong)",
                          borderRadius: "var(--radius-sm, 4px)"
                        }}
                      >
                        {versionDocs.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="archive-filter-bar">
                    <div className="scrollable-filter-strip" role="tablist" aria-label="Filter version diff fields">
                      {(["ALL", "CHANGED", "ADDED", "REMOVED", "UNCHANGED"] as const).map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          role="tab"
                          aria-selected={diffFilter === kind}
                          className={`filter-rect ${diffFilter === kind ? "active" : ""}`}
                          onClick={() => setDiffFilter(kind)}
                        >
                          {kind === "ALL"
                            ? `All Fields (${versionDiffRows.length})`
                            : `${kind.charAt(0) + kind.slice(1).toLowerCase()} (${versionDiffCounts[kind]})`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="comparison-grid">
                    {filteredVersionRows.map((row) => (
                      <article key={row.field} className="comparison-card">
                        <div className="comparison-card-header">
                          <div>
                            <span className="mono-id">FIELD DIFF</span>
                            <h3 className="comparison-field-title">{row.field}</h3>
                          </div>
                          <span
                            className={`status-tag-rect ${
                              row.changeType === "UNCHANGED"
                                ? "pass"
                                : row.changeType === "CHANGED" || row.changeType === "REMOVED"
                                ? "fail"
                                : "warn"
                            }`}
                          >
                            {row.changeType}
                          </span>
                        </div>

                        <div className="comparison-sides">
                          <div className="comparison-side">
                            <div className="side-label">A &middot; {resolvedDocA?.label}</div>
                            <div className="side-value">
                              {row.a ? (
                                row.a.value.includes("[REDACTED") ? (
                                  <span className="redacted-privacy-pill">Confidential token (masked)</span>
                                ) : (
                                  row.a.value
                                )
                              ) : (
                                <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Not present</span>
                              )}
                            </div>
                            <div className="side-footer">
                              <span>{row.a?.page !== null && row.a?.page !== undefined ? `Page ${row.a.page}` : "Page unavailable"}</span>
                              {row.a?.evidence?.hasProvenance && row.a.page !== null && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-xs"
                                  onClick={() => onInspectEvidence(row.a!.evidence!)}
                                >
                                  <IconEye size={12} /> View Source
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="comparison-side">
                            <div className="side-label">B &middot; {resolvedDocB?.label}</div>
                            <div className="side-value">
                              {row.b ? (
                                row.b.value.includes("[REDACTED") ? (
                                  <span className="redacted-privacy-pill">Confidential token (masked)</span>
                                ) : (
                                  row.b.value
                                )
                              ) : (
                                <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Not present</span>
                              )}
                            </div>
                            <div className="side-footer">
                              <span>{row.b?.page !== null && row.b?.page !== undefined ? `Page ${row.b.page}` : "Page unavailable"}</span>
                              {row.b?.evidence?.hasProvenance && row.b.page !== null && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-xs"
                                  onClick={() => onInspectEvidence(row.b!.evidence!)}
                                >
                                  <IconEye size={12} /> View Source
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};
