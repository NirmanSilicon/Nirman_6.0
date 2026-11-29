import React from "react";
import { isValidBoundingBox } from "../../shared/coordinates.ts";
import type { EvidenceProvenanceDTO, RedactedFinding } from "../../shared/types.ts";
import {
  IconAlertTriangle,
  IconCheckCircle,
  IconDocument,
  IconEye,
  IconInfo,
  IconLock,
  IconXCircle
} from "./Icons.tsx";

export interface EvidenceCorrectionRecord {
  doc_type: string;
  field_name: string;
  original_ocr_value: string;
  corrected_value: string;
  timestamp: string;
}

export interface EvidenceExplorerPanelProps {
  finding: RedactedFinding | null;
  corrections?: EvidenceCorrectionRecord[];
  onInspectEvidence?: (ruleId: string, ev: EvidenceProvenanceDTO) => void;
  onCorrectField?: (docType: string, fieldName: string, currentSnippet: string) => void;
}

interface StatusPresentation {
  label: string;
  bg: string;
  text: string;
  border: string;
  icon: React.ReactNode;
}

function getStatusPresentation(status: string): StatusPresentation {
  const normalized = (status || "").toUpperCase();
  switch (normalized) {
    case "PASS":
      return {
        label: "PASS",
        bg: "var(--tone-pass-bg)",
        text: "var(--tone-pass-text)",
        border: "var(--tone-pass-border)",
        icon: <IconCheckCircle size={13} />
      };
    case "WARN":
      return {
        label: "WARN",
        bg: "var(--tone-warn-bg)",
        text: "var(--tone-warn-text)",
        border: "var(--tone-warn-border)",
        icon: <IconAlertTriangle size={13} />
      };
    case "REVIEW":
    case "MANUAL_REVIEW":
      return {
        label: normalized,
        bg: "var(--tone-warn-bg)",
        text: "var(--tone-warn-text)",
        border: "var(--tone-warn-border)",
        icon: <IconInfo size={13} />
      };
    case "MISSING":
    case "FAIL":
    default:
      return {
        label: normalized || "FAIL",
        bg: "var(--tone-fail-bg)",
        text: "var(--tone-fail-text)",
        border: "var(--tone-fail-border)",
        icon: <IconXCircle size={13} />
      };
  }
}

function isValidPageNumber(pageNumber: number | null | undefined): pageNumber is number {
  return typeof pageNumber === "number" && Number.isInteger(pageNumber) && pageNumber > 0;
}

function formatBoundingBox(bbox: EvidenceProvenanceDTO["bounding_box"]): string {
  if (!isValidBoundingBox(bbox)) {
    return "Coordinates unavailable";
  }
  const formatted = bbox.map((coord) =>
    Number.isInteger(coord) ? String(coord) : coord.toFixed(1)
  );
  return `[${formatted.join(", ")}]`;
}

function formatConfidence(confidence: number | null | undefined): string {
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) {
    return "Not reported";
  }
  const pct = confidence <= 1 ? Math.round(confidence * 100) : Math.round(confidence);
  return `${pct}%`;
}

function formatExtractionMethod(method: string | undefined): string {
  if (!method) return "Unknown";
  switch (method.toUpperCase()) {
    case "TESSERACT_OCR":
      return "Tesseract OCR";
    case "NATIVE_VECTOR":
      return "Native Vector Text";
    case "NONE":
      return "Unlocated";
    default:
      return method;
  }
}

function findMatchingCorrection(
  corrections: EvidenceCorrectionRecord[] | undefined,
  docType: string,
  fieldName: string
): EvidenceCorrectionRecord | null {
  if (!corrections || corrections.length === 0) return null;
  const targetDoc = (docType || "").trim().toLowerCase();
  const targetField = (fieldName || "").trim().toLowerCase();
  if (!targetDoc || !targetField) return null;

  const matches = corrections.filter(
    (c) =>
      c.doc_type.trim().toLowerCase() === targetDoc &&
      c.field_name.trim().toLowerCase() === targetField
  );
  if (matches.length === 0) return null;

  return matches.reduce((latest, current) => {
    const latestMs = Date.parse(latest.timestamp);
    const currentMs = Date.parse(current.timestamp);
    if (!Number.isNaN(currentMs) && !Number.isNaN(latestMs)) {
      return currentMs >= latestMs ? current : latest;
    }
    return current;
  });
}

const monoStyle: React.CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "0.78rem"
};

const panelStyle: React.CSSProperties = {
  backgroundColor: "var(--bg-surface)",
  border: "1px solid var(--rule-strong)",
  borderRadius: "var(--radius-sm, 4px)",
  padding: "20px",
  color: "var(--text-main)",
  fontFamily: "var(--font-sans)",
  display: "flex",
  flexDirection: "column",
  gap: "18px"
};

const cardStyle: React.CSSProperties = {
  backgroundColor: "var(--bg-surface-elevated)",
  border: "1px solid var(--rule-subtle)",
  borderRadius: "var(--radius-sm, 4px)",
  padding: "16px",
  display: "flex",
  flexDirection: "column",
  gap: "12px"
};

export const EvidenceExplorerPanel: React.FC<EvidenceExplorerPanelProps> = ({
  finding,
  corrections,
  onInspectEvidence,
  onCorrectField
}) => {
  if (!finding) {
    return (
      <section
        style={panelStyle}
        aria-label="Evidence Explorer"
        data-testid="evidence-explorer-empty-selection"
      >
        <div
          style={{
            border: "1px solid var(--rule-subtle)",
            borderRadius: "var(--radius-sm, 4px)",
            backgroundColor: "var(--bg-surface-soft)",
            padding: "24px 20px",
            textAlign: "left"
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "var(--text-muted)",
              marginBottom: "6px"
            }}
          >
            <IconDocument size={16} />
            <span style={{ fontSize: "0.82rem", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Evidence Explorer
            </span>
          </div>
          <h3
            style={{
              margin: "0 0 6px 0",
              fontFamily: "var(--heading-sec-font, var(--font-serif-primary))",
              fontSize: "1.15rem",
              fontWeight: 600,
              color: "var(--text-main)"
            }}
          >
            No finding selected
          </h3>
          <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--text-secondary)" }}>
            Select a validation finding to inspect its rule provenance, page location, coordinates, and human corrections.
          </p>
        </div>
      </section>
    );
  }

  const statusInfo = getStatusPresentation(finding.status);
  const evidenceList = Array.isArray(finding.evidence) ? finding.evidence : [];

  return (
    <section
      style={panelStyle}
      aria-label={`Evidence Explorer for rule ${finding.rule_id}`}
      data-testid="evidence-explorer-panel"
    >
      {/* Finding Header & Rule Identity */}
      <header
        style={{
          borderBottom: "1px solid var(--rule-subtle)",
          paddingBottom: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px"
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                ...monoStyle,
                fontWeight: 700,
                padding: "3px 8px",
                borderRadius: "var(--radius-sm, 4px)",
                backgroundColor: "var(--bg-surface-soft)",
                border: "1px solid var(--rule-strong)",
                color: "var(--text-main)"
              }}
              title="Validation rule ID"
            >
              {finding.rule_id}
            </span>

            {finding.reason_code && (
              <span
                style={{
                  ...monoStyle,
                  padding: "3px 8px",
                  borderRadius: "var(--radius-sm, 4px)",
                  backgroundColor: "var(--bg-surface-elevated)",
                  border: "1px solid var(--rule-subtle)",
                  color: "var(--text-secondary)"
                }}
                title="Reason code"
              >
                REASON: {finding.reason_code}
              </span>
            )}
          </div>

          <span
            role="status"
            aria-label={`Finding status: ${statusInfo.label}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "3px 10px",
              borderRadius: "var(--radius-sm, 4px)",
              backgroundColor: statusInfo.bg,
              color: statusInfo.text,
              border: `1px solid ${statusInfo.border}`,
              fontSize: "0.78rem",
              fontWeight: 700,
              letterSpacing: "0.02em"
            }}
          >
            {statusInfo.icon}
            {statusInfo.label}
          </span>
        </div>

        <h3
          style={{
            margin: 0,
            fontFamily: "var(--heading-sec-font, var(--font-serif-primary))",
            fontSize: "1.2rem",
            fontWeight: 600,
            lineHeight: 1.3,
            color: "var(--text-main)"
          }}
        >
          {finding.rule_name || finding.field || finding.rule_id}
        </h3>

        {!finding.reason_code && (
          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
            Reason code: <span style={monoStyle}>NONE</span>
          </div>
        )}
      </header>

      {/* Explanation & Remediation */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div>
          <div
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
              marginBottom: "4px"
            }}
          >
            Explanation
          </div>
          <p
            style={{
              margin: 0,
              fontSize: "0.95rem",
              lineHeight: 1.55,
              color: "var(--text-main)"
            }}
          >
            {finding.message || "No explanation recorded for this finding."}
          </p>
        </div>

        {finding.remediation && (
          <div
            style={{
              backgroundColor: "var(--bg-surface-soft)",
              border: "1px solid var(--rule-subtle)",
              borderLeft: "3px solid var(--brass)",
              borderRadius: "var(--radius-sm, 4px)",
              padding: "10px 14px"
            }}
          >
            <div
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: "var(--text-secondary)",
                marginBottom: "4px"
              }}
            >
              Remediation
            </div>
            <p
              style={{
                margin: 0,
                fontSize: "0.9rem",
                lineHeight: 1.5,
                color: "var(--text-secondary)"
              }}
            >
              {finding.remediation}
            </p>
          </div>
        )}
      </div>

      {/* Provenance Items */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid var(--rule-subtle)",
            paddingTop: "14px"
          }}
        >
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              color: "var(--text-muted)"
            }}
          >
            Evidence Provenance
          </span>
          <span style={{ ...monoStyle, color: "var(--text-muted)" }}>
            {evidenceList.length} {evidenceList.length === 1 ? "anchor" : "anchors"}
          </span>
        </div>

        {evidenceList.length === 0 ? (
          <div
            role="status"
            style={{
              backgroundColor: "var(--bg-surface-soft)",
              border: "1px solid var(--rule-subtle)",
              borderRadius: "var(--radius-sm, 4px)",
              padding: "16px",
              color: "var(--text-secondary)",
              fontSize: "0.9rem"
            }}
            data-testid="evidence-empty-provenance"
          >
            No region provenance recorded for this finding
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {evidenceList.map((ev, index) => {
              const hasValidPage = isValidPageNumber(ev.page_number);
              const hasValidBBox = isValidBoundingBox(ev.bounding_box);
              const canInspect = Boolean(onInspectEvidence && hasValidPage && hasValidBBox);
              const fieldName = ev.extracted_field || finding.field || "";
              const correction = findMatchingCorrection(
                corrections,
                ev.document_type,
                fieldName
              );
              const isRedacted = Boolean(ev.raw_snippet && ev.raw_snippet.includes("[REDACTED"));
              const currentSnippetValue = correction
                ? correction.corrected_value
                : ev.raw_snippet || "";

              return (
                <article
                  key={`${ev.document_type}-${fieldName}-${ev.page_number ?? "na"}-${index}`}
                  style={cardStyle}
                  aria-label={`Evidence anchor ${index + 1} from ${ev.document_type || "document"}`}
                >
                  {/* Source document & page */}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      paddingBottom: "8px",
                      borderBottom: "1px solid var(--rule-subtle)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                      <IconDocument size={14} style={{ color: "var(--brass)", flexShrink: 0 }} />
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: "0.92rem",
                          color: "var(--text-main)"
                        }}
                      >
                        {ev.document_type || "Unknown document"}
                      </span>
                      {ev.file_name && (
                        <span
                          style={{
                            ...monoStyle,
                            color: "var(--text-muted)",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap"
                          }}
                          title={ev.file_name}
                        >
                          ({ev.file_name})
                        </span>
                      )}
                    </div>

                    <span
                      style={{
                        ...monoStyle,
                        padding: "2px 8px",
                        borderRadius: "var(--radius-sm, 4px)",
                        border: "1px solid var(--rule-strong)",
                        backgroundColor: hasValidPage
                          ? "var(--bg-surface-soft)"
                          : "var(--bg-surface)",
                        color: hasValidPage ? "var(--text-main)" : "var(--text-muted)"
                      }}
                    >
                      {hasValidPage ? `Page ${ev.page_number}` : "Page unavailable"}
                    </span>
                  </div>

                  {/* Provenance Metadata Grid */}
                  <dl
                    style={{
                      margin: 0,
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                      gap: "10px 14px"
                    }}
                  >
                    <div>
                      <dt style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)" }}>
                        Extracted Field
                      </dt>
                      <dd style={{ margin: "2px 0 0", ...monoStyle, color: "var(--text-main)" }}>
                        {ev.extracted_field || "Not specified"}
                      </dd>
                    </div>

                    <div>
                      <dt style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)" }}>
                        Extraction Method
                      </dt>
                      <dd style={{ margin: "2px 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        {formatExtractionMethod(ev.extraction_method)}
                        {ev.extraction_method ? (
                          <span style={{ ...monoStyle, color: "var(--text-muted)", marginLeft: "6px" }}>
                            ({ev.extraction_method})
                          </span>
                        ) : null}
                      </dd>
                    </div>

                    <div>
                      <dt style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)" }}>
                        OCR Confidence
                      </dt>
                      <dd style={{ margin: "2px 0 0", ...monoStyle, color: "var(--text-main)" }}>
                        {formatConfidence(ev.ocr_confidence)}
                      </dd>
                    </div>

                    <div>
                      <dt style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)" }}>
                        Bounding Box
                      </dt>
                      <dd
                        style={{
                          margin: "2px 0 0",
                          ...monoStyle,
                          color: hasValidBBox ? "var(--text-main)" : "var(--text-muted)"
                        }}
                      >
                        {formatBoundingBox(ev.bounding_box)}
                      </dd>
                    </div>
                  </dl>

                  {/* Extracted Snippet & Human Correction Status */}
                  {correction ? (
                    <div
                      style={{
                        border: "1px solid var(--tone-pass-border)",
                        borderRadius: "var(--radius-sm, 4px)",
                        backgroundColor: "var(--bg-surface)",
                        padding: "10px 12px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "8px"
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px"
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            letterSpacing: "0.04em",
                            textTransform: "uppercase",
                            color: "var(--tone-pass-text)"
                          }}
                        >
                          Human Correction Recorded
                        </span>
                        <span style={{ ...monoStyle, color: "var(--text-muted)" }}>
                          {correction.timestamp}
                        </span>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                          gap: "10px"
                        }}
                      >
                        <div
                          style={{
                            backgroundColor: "var(--bg-surface-soft)",
                            border: "1px solid var(--rule-subtle)",
                            borderRadius: "var(--radius-sm, 4px)",
                            padding: "8px 10px"
                          }}
                        >
                          <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--text-muted)" }}>
                            Original OCR Value
                          </div>
                          <div style={{ ...monoStyle, marginTop: "3px", color: "var(--text-secondary)", wordBreak: "break-word" }}>
                            {correction.original_ocr_value || "—"}
                          </div>
                        </div>

                        <div
                          style={{
                            backgroundColor: "var(--tone-pass-bg)",
                            border: "1px solid var(--tone-pass-border)",
                            borderRadius: "var(--radius-sm, 4px)",
                            padding: "8px 10px"
                          }}
                        >
                          <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--tone-pass-text)" }}>
                            Human Corrected Value
                          </div>
                          <div style={{ ...monoStyle, marginTop: "3px", fontWeight: 700, color: "var(--tone-pass-text)", wordBreak: "break-word" }}>
                            {correction.corrected_value || "—"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: "var(--bg-surface-soft)",
                        border: "1px solid var(--rule-subtle)",
                        borderRadius: "var(--radius-sm, 4px)",
                        padding: "10px 12px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px"
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px"
                        }}
                      >
                        <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--text-muted)" }}>
                          Original OCR Snippet
                        </span>
                        <span style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                          No human correction
                        </span>
                      </div>

                      {isRedacted ? (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "0.84rem",
                            color: "var(--text-secondary)"
                          }}
                        >
                          <IconLock size={12} />
                          <span>{ev.raw_snippet}</span>
                        </div>
                      ) : ev.raw_snippet ? (
                        <code style={{ ...monoStyle, color: "var(--text-main)", wordBreak: "break-word" }}>
                          {ev.raw_snippet}
                        </code>
                      ) : (
                        <span style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                          No text snippet recorded.
                        </span>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      paddingTop: "4px"
                    }}
                  >
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                      {canInspect ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          style={{ borderRadius: "var(--radius-sm, 4px)" }}
                          onClick={() => onInspectEvidence?.(finding.rule_id, ev)}
                          aria-label={`Inspect ${ev.document_type || "document"} page ${ev.page_number} region`}
                        >
                          <IconEye size={13} />
                          Inspect region (p. {ev.page_number})
                        </button>
                      ) : (
                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                          {hasValidPage
                            ? "Region coordinates unavailable"
                            : "Page location unavailable"}
                        </span>
                      )}

                      {onCorrectField && (
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          style={{ borderRadius: "var(--radius-sm, 4px)" }}
                          onClick={() =>
                            onCorrectField(
                              ev.document_type || "",
                              fieldName,
                              currentSnippetValue
                            )
                          }
                          aria-label={`Correct field ${fieldName || "value"} in ${ev.document_type || "document"}`}
                        >
                          {correction ? "Edit correction" : "Correct field"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default EvidenceExplorerPanel;
