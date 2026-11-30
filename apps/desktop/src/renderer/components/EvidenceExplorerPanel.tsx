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
  onPrevFinding?: () => void;
  onNextFinding?: () => void;
  findingIndex?: number;
  totalFindings?: number;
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

export function isValidPageNumber(pageNumber: number | null | undefined): pageNumber is number {
  return typeof pageNumber === "number" && Number.isInteger(pageNumber) && pageNumber > 0;
}

export function canInspectEvidenceRegion(
  ev: Pick<EvidenceProvenanceDTO, "page_number" | "bounding_box"> | null | undefined
): boolean {
  return Boolean(ev && isValidPageNumber(ev.page_number) && isValidBoundingBox(ev.bounding_box));
}

export function getProvenanceUnavailableReason(
  ev: Pick<EvidenceProvenanceDTO, "page_number" | "bounding_box"> | null | undefined
): string {
  if (!ev) return "Page location and region coordinates unavailable";
  const hasValidPage = isValidPageNumber(ev.page_number);
  const hasValidBBox = isValidBoundingBox(ev.bounding_box);
  if (!hasValidPage && !hasValidBBox) {
    return "Page location and region coordinates unavailable";
  }
  if (!hasValidPage) {
    return "Page location unavailable";
  }
  if (!hasValidBBox) {
    return "Region coordinates unavailable";
  }
  return "";
}

export function clampEvidenceIndex(index: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  if (!Number.isFinite(index) || index <= 0) return 0;
  return Math.min(Math.trunc(index), Math.trunc(total) - 1);
}

export function formatBoundingBox(bbox: EvidenceProvenanceDTO["bounding_box"]): string {
  if (!isValidBoundingBox(bbox)) {
    return "Coordinates unavailable";
  }
  const formatted = bbox.map((coord) =>
    Number.isInteger(coord) ? String(coord) : coord.toFixed(1)
  );
  return `[${formatted.join(", ")}]`;
}

export function formatConfidence(confidence: number | null | undefined): string {
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) {
    return "Not reported";
  }
  const pct = confidence <= 1 ? Math.round(confidence * 100) : Math.round(confidence);
  return `${pct}%`;
}

export function formatExtractionMethod(method: string | undefined): string {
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

export function findMatchingCorrection(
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
  onCorrectField,
  onPrevFinding,
  onNextFinding,
  findingIndex,
  totalFindings
}) => {
  const [evidenceIndex, setEvidenceIndex] = React.useState<number>(0);

  const findingRuleId = finding?.rule_id ?? null;
  const evidenceCount = Array.isArray(finding?.evidence) ? finding.evidence.length : 0;

  React.useEffect(() => {
    setEvidenceIndex(0);
  }, [findingRuleId, evidenceCount]);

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
  const activeEvidenceIndex = clampEvidenceIndex(evidenceIndex, evidenceList.length);
  const activeEvidence = evidenceList.length > 0 ? evidenceList[activeEvidenceIndex] : null;

  const hasFindingPosition =
    typeof findingIndex === "number" &&
    Number.isFinite(findingIndex) &&
    typeof totalFindings === "number" &&
    Number.isFinite(totalFindings) &&
    totalFindings > 0;
  const safeTotalFindings = hasFindingPosition ? Math.trunc(totalFindings) : 0;
  const safeFindingIndex = hasFindingPosition
    ? Math.max(0, Math.min(Math.trunc(findingIndex), safeTotalFindings - 1))
    : 0;
  const showFindingNav = Boolean(onPrevFinding || onNextFinding || hasFindingPosition);
  const canPrevFinding = Boolean(onPrevFinding) && (!hasFindingPosition || safeFindingIndex > 0);
  const canNextFinding =
    Boolean(onNextFinding) && (!hasFindingPosition || safeFindingIndex < safeTotalFindings - 1);

  return (
    <section
      style={panelStyle}
      aria-label={`Evidence Explorer for rule ${finding.rule_id}`}
      data-testid="evidence-explorer-panel"
    >
      {showFindingNav && (
        <div
          data-testid="finding-navigation-bar"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            paddingBottom: "12px",
            borderBottom: "1px solid var(--rule-subtle)"
          }}
        >
          <span
            data-testid="finding-position-label"
            style={{
              ...monoStyle,
              color: "var(--text-secondary)",
              fontWeight: 600
            }}
          >
            {hasFindingPosition
              ? `Finding ${safeFindingIndex + 1} of ${safeTotalFindings}`
              : "Finding Navigation"}
          </span>

          {(onPrevFinding || onNextFinding) && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                style={{ borderRadius: "var(--radius-sm, 4px)" }}
                onClick={onPrevFinding}
                disabled={!canPrevFinding}
                aria-label="Previous finding"
                data-testid="prev-finding-btn"
              >
                Previous finding
              </button>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                style={{ borderRadius: "var(--radius-sm, 4px)" }}
                onClick={onNextFinding}
                disabled={!canNextFinding}
                aria-label="Next finding"
                data-testid="next-finding-btn"
              >
                Next finding
              </button>
            </div>
          )}
        </div>
      )}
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
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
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

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            {evidenceList.length > 1 && (
              <div
                data-testid="evidence-pagination-controls"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <span
                  data-testid="evidence-pagination-label"
                  style={{ ...monoStyle, color: "var(--text-main)", fontWeight: 600 }}
                >
                  Evidence {activeEvidenceIndex + 1} of {evidenceList.length}
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  style={{ borderRadius: "var(--radius-sm, 4px)" }}
                  onClick={() => setEvidenceIndex((idx) => Math.max(0, idx - 1))}
                  disabled={activeEvidenceIndex <= 0}
                  aria-label="Previous evidence"
                  data-testid="prev-evidence-btn"
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  style={{ borderRadius: "var(--radius-sm, 4px)" }}
                  onClick={() =>
                    setEvidenceIndex((idx) => Math.min(evidenceList.length - 1, idx + 1))
                  }
                  disabled={activeEvidenceIndex >= evidenceList.length - 1}
                  aria-label="Next evidence"
                  data-testid="next-evidence-btn"
                >
                  Next
                </button>
              </div>
            )}

            <span style={{ ...monoStyle, color: "var(--text-muted)" }}>
              {evidenceList.length} {evidenceList.length === 1 ? "anchor" : "anchors"}
            </span>
          </div>
        </div>

        {evidenceList.length === 0 || !activeEvidence ? (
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
          (() => {
            const ev = activeEvidence;
            const hasValidPage = isValidPageNumber(ev.page_number);
            const hasValidBBox = isValidBoundingBox(ev.bounding_box);
            const canInspect = Boolean(onInspectEvidence && canInspectEvidenceRegion(ev));
            const fieldName = ev.extracted_field || finding.field || "";
            const correction = findMatchingCorrection(
              corrections,
              ev.document_type,
              fieldName
            );
            const ocrSnippetText = ev.raw_snippet || correction?.original_ocr_value || "";
            const isRedacted = Boolean(ocrSnippetText && ocrSnippetText.includes("[REDACTED"));
            const currentSnippetValue = correction
              ? correction.corrected_value
              : ev.raw_snippet || "";

            return (
              <article
                key={`${finding.rule_id}-${ev.document_type}-${fieldName}-${ev.page_number ?? "na"}-${activeEvidenceIndex}`}
                style={cardStyle}
                aria-label={`Evidence anchor ${activeEvidenceIndex + 1} from ${ev.document_type || "document"}`}
                data-testid="evidence-anchor-card"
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

                {/* Separated Comparison: OCR Extracted Value/Snippet, Normalized/Rule Status, Human-Corrected Value */}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {/* 1. OCR Extracted Value / Snippet */}
                  <div
                    data-testid="evidence-ocr-snippet"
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
                      <span
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          letterSpacing: "0.03em",
                          textTransform: "uppercase",
                          color: "var(--text-muted)"
                        }}
                      >
                        OCR Extracted Value / Snippet
                      </span>
                      <span style={{ ...monoStyle, fontSize: "0.72rem", color: "var(--text-muted)" }}>
                        {formatExtractionMethod(ev.extraction_method)}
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
                        <span>{ocrSnippetText}</span>
                      </div>
                    ) : ocrSnippetText ? (
                      <code style={{ ...monoStyle, color: "var(--text-main)", wordBreak: "break-word" }}>
                        {ocrSnippetText}
                      </code>
                    ) : (
                      <span style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                        No OCR text snippet recorded.
                      </span>
                    )}
                  </div>

                  {/* 2. Normalized / Rule Status */}
                  <div
                    data-testid="evidence-rule-status"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      border: "1px solid var(--rule-subtle)",
                      borderRadius: "var(--radius-sm, 4px)",
                      padding: "10px 12px",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px"
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          letterSpacing: "0.03em",
                          textTransform: "uppercase",
                          color: "var(--text-muted)"
                        }}
                      >
                        Normalized / Rule Status
                      </span>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                        <span style={{ ...monoStyle, color: "var(--text-main)" }}>
                          Field: {fieldName || "Not specified"}
                        </span>
                        {finding.match_grade && (
                          <span style={{ ...monoStyle, color: "var(--text-secondary)" }}>
                            Match: {finding.match_grade}
                          </span>
                        )}
                        {finding.reason_code && (
                          <span style={{ ...monoStyle, color: "var(--text-secondary)" }}>
                            Reason: {finding.reason_code}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "2px 8px",
                        borderRadius: "var(--radius-sm, 4px)",
                        backgroundColor: statusInfo.bg,
                        color: statusInfo.text,
                        border: `1px solid ${statusInfo.border}`,
                        fontSize: "0.74rem",
                        fontWeight: 700
                      }}
                    >
                      {statusInfo.icon}
                      {statusInfo.label}
                    </span>
                  </div>

                  {/* 3. Human-Corrected Value (only when present) */}
                  {correction && (
                    <div
                      data-testid="evidence-human-correction"
                      style={{
                        backgroundColor: "var(--tone-pass-bg)",
                        border: "1px solid var(--tone-pass-border)",
                        borderRadius: "var(--radius-sm, 4px)",
                        padding: "10px 12px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px"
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
                            fontSize: "0.74rem",
                            fontWeight: 700,
                            letterSpacing: "0.03em",
                            textTransform: "uppercase",
                            color: "var(--tone-pass-text)"
                          }}
                        >
                          Human-Corrected Value
                        </span>
                        <span style={{ ...monoStyle, fontSize: "0.72rem", color: "var(--text-muted)" }}>
                          {correction.timestamp}
                        </span>
                      </div>

                      <div
                        style={{
                          ...monoStyle,
                          fontWeight: 700,
                          color: "var(--tone-pass-text)",
                          wordBreak: "break-word"
                        }}
                      >
                        {correction.corrected_value || "—"}
                      </div>

                      {correction.original_ocr_value && (
                        <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                          Original OCR at correction:{" "}
                          <span style={monoStyle}>{correction.original_ocr_value}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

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
                        aria-label={`Jump to page ${ev.page_number} and inspect ${ev.document_type || "document"} region`}
                        data-testid="inspect-region-btn"
                      >
                        <IconEye size={13} />
                        Jump to page {ev.page_number} · Inspect region
                      </button>
                    ) : (
                      <span
                        data-testid="inspect-region-unavailable"
                        style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}
                      >
                        {canInspectEvidenceRegion(ev)
                          ? `Page ${ev.page_number} region located`
                          : getProvenanceUnavailableReason(ev)}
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
                        data-testid="correct-field-btn"
                      >
                        {correction ? "Edit correction" : "Correct field"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })()
        )}
      </div>
    </section>
  );
};

export default EvidenceExplorerPanel;
