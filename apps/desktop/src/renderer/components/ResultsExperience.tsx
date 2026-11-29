import React, { useMemo, useState } from "react";
import type {
  AuditRunRecordDTO,
  DocumentDescriptor,
  DocumentQualityItemDTO,
  DuplicateSummaryDTO,
  EvidenceGraphDTO,
  EvidenceProvenanceDTO,
  HumanCorrectionDTO,
  NormalizedEvidenceItem,
  ReadinessSummaryDTO,
  RedactedAuditResult,
  RedactedFinding,
  RunComparisonDTO
} from "../../shared/types.ts";
import { toPlainFinding } from "../utils/plainLanguage.ts";
import { EvidenceExplorerPanel } from "./EvidenceExplorerPanel.tsx";

type ExpiryBadgeStatus = "VALID" | "EXPIRING_SOON" | "EXPIRED" | "UNCERTAIN";

interface ExpiryTrackerItem {
  ruleId: string;
  label: string;
  documentName: string;
  status: ExpiryBadgeStatus;
  detail: string;
}

function parseIsoDateStrict(raw: string): Date | null {
  const m = raw.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

function classifyExpiryFromFinding(
  finding: RedactedFinding,
  ruleEv: NormalizedEvidenceItem[],
  asOfDate: Date
): ExpiryTrackerItem | null {
  const haystack = `${finding.rule_id} ${finding.rule_name} ${finding.field}`.toUpperCase();
  const isExpiryRelated =
    haystack.includes("EXPIR") ||
    haystack.includes("VALID") ||
    haystack.includes("VALIDITY");
  if (!isExpiryRelated) return null;

  const docName =
    ruleEv[0]?.fileName || finding.documents_involved?.[0] || "Uploaded document";
  const snippet = ruleEv.map((e) => e.rawSnippet).find((s) => Boolean(s)) || "";
  const parsedExpiry = parseIsoDateStrict(snippet);

  let status: ExpiryBadgeStatus = "UNCERTAIN";
  let detail = "Expiry date could not be reliably interpreted; human verification required.";

  if (parsedExpiry) {
    const diffDays = Math.floor(
      (parsedExpiry.getTime() - asOfDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays < 0) {
      status = "EXPIRED";
      detail = `Expired ${Math.abs(diffDays)} day(s) before ${asOfDate.toISOString().slice(0, 10)}.`;
    } else if (diffDays <= 30) {
      status = "EXPIRING_SOON";
      detail = `Expires in ${diffDays} day(s) (${parsedExpiry.toISOString().slice(0, 10)}).`;
    } else {
      status = "VALID";
      detail = `Valid for ${diffDays} day(s) until ${parsedExpiry.toISOString().slice(0, 10)}.`;
    }
  } else if (finding.status === "PASS") {
    status = "VALID";
    detail = "Validity check passed.";
  } else if (finding.status === "FAIL") {
    status = "EXPIRED";
    detail = finding.message || "Document validity check failed.";
  } else if (finding.status === "WARN") {
    status = "EXPIRING_SOON";
    detail = finding.message || "Document may be expiring soon.";
  }

  return {
    ruleId: finding.rule_id,
    label: finding.rule_name || finding.field,
    documentName: docName,
    status,
    detail
  };
}

export interface ResultsExperienceProps {
  auditResult: RedactedAuditResult;
  documents: DocumentDescriptor[];
  evidenceItems: NormalizedEvidenceItem[];
  previousScore: number | null;
  evidenceGraph?: EvidenceGraphDTO | null;
  duplicates?: DuplicateSummaryDTO | null;
  auditHistory?: AuditRunRecordDTO[];
  runComparison?: RunComparisonDTO | null;
  qualityAndExpiry?: DocumentQualityItemDTO[];
  readinessSummary?: ReadinessSummaryDTO | null;
  humanCorrections?: HumanCorrectionDTO[];
  onRecordCorrection?: (docType: string, fieldName: string, originalOcrValue: string, correctedValue: string) => void;
  onInspectDocument: (ruleId: string, evidence?: NormalizedEvidenceItem) => void;
  onOpenComparison: () => void;
  onReplaceDocumentByName: (documentName: string) => void;
  onExportReport: (format: "markdown" | "json") => void;
  onStartNewCheck: () => void;
  onClearSession: () => void;
}

export const ResultsExperience: React.FC<ResultsExperienceProps> = ({
  auditResult,
  documents,
  evidenceItems,
  previousScore,
  evidenceGraph,
  duplicates,
  auditHistory,
  runComparison,
  qualityAndExpiry,
  readinessSummary,
  humanCorrections,
  onRecordCorrection,
  onInspectDocument,
  onOpenComparison,
  onReplaceDocumentByName,
  onExportReport,
  onStartNewCheck,
  onClearSession
}) => {
  const [showOkayGroup, setShowOkayGroup] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [exploredRuleId, setExploredRuleId] = useState<string | null>(() => auditResult.findings[0]?.rule_id || null);
  const [correctionDraft, setCorrectionDraft] = useState<{ docType: string; fieldName: string; original: string; value: string } | null>(null);

  const grouped = useMemo(() => {
    const attention: { finding: RedactedFinding; plain: ReturnType<typeof toPlainFinding> }[] = [];
    const missing: { finding: RedactedFinding; plain: ReturnType<typeof toPlainFinding> }[] = [];
    const possible: { finding: RedactedFinding; plain: ReturnType<typeof toPlainFinding> }[] = [];
    const okay: { finding: RedactedFinding; plain: ReturnType<typeof toPlainFinding> }[] = [];

    for (const finding of auditResult.findings) {
      const plain = toPlainFinding(finding, evidenceItems);
      if (plain.group === "attention") attention.push({ finding, plain });
      else if (plain.group === "missing") missing.push({ finding, plain });
      else if (plain.group === "possible") possible.push({ finding, plain });
      else okay.push({ finding, plain });
    }

    return { attention, missing, possible, okay };
  }, [auditResult.findings, evidenceItems]);

  const readinessBreakdown = useMemo(() => {
    const missingCount = auditResult.findings.filter((f) => f.status === "MISSING").length;
    const totalDocs = Math.max(documents.length, 1);
    const documentCompleteness =
      documents.length === 0
        ? 0
        : Math.max(0, Math.round(((totalDocs - Math.min(missingCount, totalDocs)) / totalDocs) * 100));

    const docConfs = (auditResult.documents || [])
      .map((d) => d.mean_ocr_confidence)
      .filter((c): c is number => typeof c === "number" && Number.isFinite(c));
    const evConfs = evidenceItems
      .map((e) => e.ocrConfidence)
      .filter((c): c is number => typeof c === "number" && Number.isFinite(c));
    const allConfs = docConfs.length > 0 ? docConfs : evConfs;
    const ocrQuality =
      allConfs.length > 0
        ? Math.round((allConfs.reduce((sum, v) => sum + (v > 1 ? v / 100 : v), 0) / allConfs.length) * 100)
        : documents.length > 0
        ? 100
        : 0;

    const totalRules = auditResult.findings.length;
    const ruleScoreSum = auditResult.findings.reduce((acc, f) => {
      if (f.status === "PASS") return acc + 1;
      if (f.status === "WARN" || f.status === "MANUAL_REVIEW") return acc + 0.5;
      return acc;
    }, 0);
    const rulePassRate = totalRules > 0 ? Math.round((ruleScoreSum / totalRules) * 100) : 100;

    const crossFindings = auditResult.findings.filter(
      (f) =>
        (f.documents_involved?.length || 0) >= 2 ||
        f.field.includes("CONSISTENCY") ||
        f.field.includes("NAME") ||
        f.field.includes("DOB")
    );
    const crossScoreSum = crossFindings.reduce((acc, f) => {
      if (f.status === "PASS") return acc + 1;
      if (f.status === "WARN" || f.status === "MANUAL_REVIEW") return acc + 0.5;
      return acc;
    }, 0);
    const crossDocConsistency =
      crossFindings.length > 0 ? Math.round((crossScoreSum / crossFindings.length) * 100) : 100;

    const score = auditResult.readiness_score;
    const band =
      documentCompleteness < 60 || score < 50
        ? "INCOMPLETE"
        : score >= 80 && documentCompleteness >= 80 && crossDocConsistency >= 60
        ? "READY_FOR_REVIEW"
        : "NEEDS_ATTENTION";

    return {
      score,
      band,
      components: [
        { key: "document_completeness", label: "Document Completeness", value: documentCompleteness },
        { key: "ocr_quality", label: "OCR / Legibility Quality", value: ocrQuality },
        { key: "rule_pass_rate", label: "Rule Pass Rate", value: rulePassRate },
        { key: "cross_doc_consistency", label: "Cross-Doc Consistency", value: crossDocConsistency }
      ]
    };
  }, [auditResult, documents.length, evidenceItems]);

  const expiryItems = useMemo(() => {
    const asOfDate =
      (auditResult.as_of && parseIsoDateStrict(auditResult.as_of)) ||
      new Date();
    const items: ExpiryTrackerItem[] = [];
    for (const finding of auditResult.findings) {
      const ruleEv = evidenceItems.filter((ev) => ev.ruleId === finding.rule_id);
      const item = classifyExpiryFromFinding(finding, ruleEv, asOfDate);
      if (item) items.push(item);
    }
    return items;
  }, [auditResult.as_of, auditResult.findings, evidenceItems]);

  const expiryByRuleId = useMemo(() => {
    const map = new Map<string, ExpiryTrackerItem>();
    for (const item of expiryItems) {
      map.set(item.ruleId, item);
    }
    return map;
  }, [expiryItems]);

  const verdict = useMemo(() => {
    const issueCount = grouped.attention.length + grouped.missing.length + grouped.possible.length;
    if (auditResult.overall_status === "NO_ISSUES_FOUND" && issueCount === 0) {
      return {
        tone: "pass",
        badge: "Check complete · Everything looks consistent",
        headline: "Your documents look ready for review.",
        summary: `We checked ${documents.length} document${documents.length === 1 ? "" : "s"} and found no discrepancies or missing requirements.`,
        nextStep: "You can save a summary report for your records or review individual pages if you wish."
      };
    }
    if (grouped.attention.length === 0 && grouped.missing.length === 0 && grouped.possible.length > 0) {
      return {
        tone: "warn",
        badge: "Check complete · Needs a quick look",
        headline: "A few details could use your confirmation.",
        summary: `We reviewed ${documents.length} document${documents.length === 1 ? "" : "s"} and noticed ${grouped.possible.length} item${grouped.possible.length === 1 ? "" : "s"} that look slightly different or were hard to read clearly.`,
        nextStep: "Read the items below and open the document preview to confirm everything is accurate."
      };
    }
    return {
      tone: "fail",
      badge: "Check complete · Attention needed",
      headline: "Some details need attention before you submit.",
      summary: `We reviewed ${documents.length} document${documents.length === 1 ? "" : "s"} and found ${issueCount} item${issueCount === 1 ? "" : "s"} to check or replace.`,
      nextStep: "Start with the items under Needs your attention or Missing information below."
    };
  }, [auditResult.overall_status, documents.length, grouped]);

  const renderFindingArticle = (
    item: { finding: RedactedFinding; plain: ReturnType<typeof toPlainFinding> }
  ) => {
    const { finding, plain } = item;
    const ruleEv = evidenceItems.filter((ev) => ev.ruleId === finding.rule_id);
    const primaryLocatedEv = ruleEv.find(
      (ev) => ev.hasProvenance && ev.pageNumber !== null && ev.pageNumber > 0
    );
    const classCss =
      plain.group === "attention" || plain.group === "missing"
        ? "attention"
        : plain.group === "possible"
        ? "possible"
        : "okay";

    const expiryInfo = expiryByRuleId.get(finding.rule_id);
    const expiryTone =
      expiryInfo?.status === "VALID"
        ? "pass"
        : expiryInfo?.status === "EXPIRED"
        ? "fail"
        : "warn";

    return (
      <article key={finding.rule_id} className="finding-article" id={`finding-${finding.rule_id}`}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <span className={`classification-label ${classCss}`}>{plain.classification}</span>
          {expiryInfo && (
            <span className={`status-tag-rect ${expiryTone}`} title={expiryInfo.detail}>
              Validity: {expiryInfo.status.replace(/_/g, " ")}
            </span>
          )}
        </div>
        <h3 className="finding-article-title">{plain.title}</h3>

        <div className="finding-detail-grid">
          <div>
            <div className="finding-block-label">What we noticed</div>
            <div className="body-copy">{plain.whatWeNoticed}</div>
          </div>

          <div>
            <div className="finding-block-label">Where we found it</div>
            <div className="body-copy">{plain.whereFound}</div>
          </div>

          <div>
            <div className="finding-block-label">Why this matters</div>
            <div className="body-copy">{plain.whyItMatters}</div>
          </div>

          {plain.whatYouCanDo.length > 0 && (
            <div>
              <div className="finding-block-label">What you can do</div>
              <ul style={{ margin: "4px 0 0", paddingLeft: "20px" }} className="body-copy">
                {plain.whatYouCanDo.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="finding-block-label">What happens next</div>
            <div className="support-copy">{plain.whatHappensNext}</div>
          </div>
        </div>

        <div className="finding-action-bar">
          {primaryLocatedEv && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onInspectDocument(finding.rule_id, primaryLocatedEv)}
            >
              View in document
            </button>
          )}
          {finding.documents_involved && finding.documents_involved.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onReplaceDocumentByName(finding.documents_involved[0])}
            >
              Replace {finding.documents_involved[0].toLowerCase().replace(/_/g, " ")}
            </button>
          )}
        </div>

        <details className="tech-disclosure">
          <summary>Technical &amp; source details</summary>
          <div className="tech-disclosure-body">
            <div className="tech-meta">
              Rule: {finding.rule_id} &middot; Status: {finding.status}
              {finding.reason_code ? ` · Reason: ${finding.reason_code}` : ""}
              {finding.statutory_reference ? ` · Reference: ${finding.statutory_reference}` : ""}
            </div>
            {ruleEv.length > 0 && (
              <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px" }}>
                {ruleEv.map((ev) => (
                  <div key={ev.id} className="support-copy">
                    <strong>{ev.fileName || ev.documentType}</strong>{" "}
                    ({ev.pageNumber !== null ? `Page ${ev.pageNumber}` : "Page unavailable"}) &middot;{" "}
                    {ev.extractionMethod === "TESSERACT_OCR"
                      ? "Text read from image"
                      : ev.extractionMethod === "NONE"
                      ? "Unlocated"
                      : "Digital PDF text"}
                    {ev.ocrConfidence !== null ? ` (${Math.round(ev.ocrConfidence * 100)}% legibility)` : ""}
                    {ev.rawSnippet && !ev.rawSnippet.includes("[REDACTED")
                      ? ` — “${ev.rawSnippet}”`
                      : ev.rawSnippet.includes("[REDACTED")
                      ? " — Personal details masked for privacy"
                      : ""}
                  </div>
                ))}
              </div>
            )}
          </div>
        </details>
      </article>
    );
  };

  return (
    <div className="page-container">
      {/* Overall Verdict */}
      <header className="verdict-header">
        <span className={`verdict-badge ${verdict.tone}`}>{verdict.badge}</span>
        <h1 className="h1-editorial">{verdict.headline}</h1>
        <p className="lead-newsreader">{verdict.summary}</p>
        <p className="body-copy">
          <strong>Next step:</strong> {verdict.nextStep}
        </p>

        {previousScore !== null && previousScore !== auditResult.readiness_score && (
          <div className="callout-newsreader" role="status">
            Updated after replacing a document: readiness score changed from{" "}
            <strong>{previousScore}/100</strong> to <strong>{auditResult.readiness_score}/100</strong>.
          </div>
        )}

        {duplicates && duplicates.duplicate_count > 0 && (
          <div className="callout-newsreader" role="status" style={{ borderLeftColor: "var(--ox-blood, #704C43)" }}>
            <strong>Duplicate Evidence Indicator ({duplicates.duplicate_count}):</strong>{" "}
            {duplicates.matches.filter((m) => m.is_duplicate).map((m) => m.basis).join(" ")}
          </div>
        )}

        {runComparison && (
          <div className="callout-newsreader" role="status" style={{ marginTop: "10px" }}>
            <strong>Re-Audit Comparison:</strong>{" "}
            Score delta <span style={{ fontVariantNumeric: "tabular-nums" }}>{runComparison.score_delta >= 0 ? `+${runComparison.score_delta}` : runComparison.score_delta}</span>{" "}
            · Resolved: {runComparison.resolved_findings.length} · New: {runComparison.new_findings.length} · Persisting: {runComparison.persisting_findings.length}
          </div>
        )}

        <div className="verdict-actions">
          <button type="button" className="btn btn-primary" onClick={() => onExportReport("markdown")}>
            Save summary report
          </button>
          <button type="button" className="btn btn-outline" onClick={onOpenComparison}>
            Compare details across documents
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onInspectDocument(auditResult.findings[0]?.rule_id || "")}
          >
            Open document viewer
          </button>
          <button type="button" className="btn btn-text" onClick={() => onExportReport("json")}>
            Export JSON
          </button>
          <button type="button" className="btn btn-text" onClick={onStartNewCheck}>
            Check another packet
          </button>
          {!confirmClear ? (
            <button type="button" className="btn btn-danger-quiet" onClick={() => setConfirmClear(true)}>
              Clear this check
            </button>
          ) : (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <button type="button" className="btn btn-destructive btn-sm" onClick={() => { setConfirmClear(false); onClearSession(); }}>
                Confirm clear
              </button>
              <button type="button" className="btn btn-text btn-sm" onClick={() => setConfirmClear(false)}>
                Keep
              </button>
            </span>
          )}
        </div>

        {/* Application Readiness Score Breakdown */}
        <section
          aria-label="Application Readiness Score Breakdown"
          style={{
            marginTop: "20px",
            padding: "16px 18px",
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--rule-subtle)",
            borderRadius: "var(--radius-md, 6px)"
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <div className="finding-block-label" style={{ marginBottom: "2px" }}>
                Application Readiness Score
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
                <strong style={{ fontSize: "1.5rem", fontFamily: "var(--font-serif-primary)", fontVariantNumeric: "tabular-nums" }}>
                  {readinessBreakdown.score}/100
                </strong>
                <span
                  className={`status-tag-rect ${
                    readinessBreakdown.band === "READY_FOR_REVIEW"
                      ? "pass"
                      : readinessBreakdown.band === "INCOMPLETE"
                      ? "fail"
                      : "warn"
                  }`}
                >
                  {readinessBreakdown.band.replace(/_/g, " ")}
                </span>
              </div>
            </div>
            <span className="support-copy" style={{ fontSize: "0.8125rem", maxWidth: "440px" }}>
              Packet readiness for human review only — <strong>NOT</strong> an official approval probability or legal eligibility determination.
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "12px",
              marginTop: "14px"
            }}
          >
            {readinessBreakdown.components.map((comp) => (
              <div
                key={comp.key}
                style={{
                  padding: "10px 12px",
                  backgroundColor: "var(--bg-surface-soft)",
                  border: "1px solid var(--rule-subtle)",
                  borderRadius: "var(--radius-sm, 4px)"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  <span>{comp.label}</span>
                  <strong style={{ fontVariantNumeric: "tabular-nums", color: "var(--text-main)" }}>
                    {comp.value}%
                  </strong>
                </div>
                <div
                  style={{
                    marginTop: "6px",
                    height: "4px",
                    backgroundColor: "var(--bg-inset)",
                    borderRadius: "2px",
                    overflow: "hidden"
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, comp.value))}%`,
                      height: "100%",
                      backgroundColor:
                        comp.value >= 80
                          ? "var(--forest, #394B3E)"
                          : comp.value >= 60
                          ? "var(--brass, #B08A55)"
                          : "var(--oxblood, #704C43)"
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Expiry & Validity Tracker */}
        {expiryItems.length > 0 && (
          <section
            aria-label="Document Expiry and Validity Tracker"
            style={{
              marginTop: "14px",
              padding: "14px 18px",
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--rule-subtle)",
              borderRadius: "var(--radius-md, 6px)"
            }}
          >
            <div className="finding-block-label" style={{ marginBottom: "8px" }}>
              Expiry &amp; Validity Tracker
            </div>
            <div style={{ display: "grid", gap: "8px" }}>
              {expiryItems.map((item) => (
                <div
                  key={item.ruleId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px",
                    padding: "8px 10px",
                    backgroundColor: "var(--bg-surface-soft)",
                    border: "1px solid var(--rule-subtle)",
                    borderRadius: "var(--radius-sm, 4px)",
                    fontSize: "0.875rem"
                  }}
                >
                  <div>
                    <strong>{item.documentName}</strong> &middot; {item.label}
                    <div className="support-copy" style={{ fontSize: "0.8125rem" }}>{item.detail}</div>
                  </div>
                  <span
                    className={`status-tag-rect ${
                      item.status === "VALID" ? "pass" : item.status === "EXPIRED" ? "fail" : "warn"
                    }`}
                  >
                    {item.status.replace(/_/g, " ")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </header>

      {/* Group 1: Needs your attention */}
      {grouped.attention.length > 0 && (
        <section className="finding-group" aria-label="Needs your attention">
          <h2 className="finding-group-title">Needs your attention ({grouped.attention.length})</h2>
          {grouped.attention.map(renderFindingArticle)}
        </section>
      )}

      {/* Group 2: Missing information */}
      {grouped.missing.length > 0 && (
        <section className="finding-group" aria-label="Missing information">
          <h2 className="finding-group-title">Missing information ({grouped.missing.length})</h2>
          {grouped.missing.map(renderFindingArticle)}
        </section>
      )}

      {/* Group 3: Possible differences */}
      {grouped.possible.length > 0 && (
        <section className="finding-group" aria-label="Possible differences">
          <h2 className="finding-group-title">Possible differences ({grouped.possible.length})</h2>
          {grouped.possible.map(renderFindingArticle)}
        </section>
      )}

      {/* Group 4: Everything else looks okay */}
      {grouped.okay.length > 0 && (
        <section className="finding-group" aria-label="Everything else looks okay">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <h2 className="finding-group-title" style={{ flex: 1 }}>
              Everything else looks okay ({grouped.okay.length})
            </h2>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => setShowOkayGroup((s) => !s)}
            >
              {showOkayGroup ? "Hide details" : "Show details"}
            </button>
          </div>
          {showOkayGroup ? (
            grouped.okay.map(renderFindingArticle)
          ) : (
            <p className="support-copy">
              {grouped.okay.length} check{grouped.okay.length === 1 ? "" : "s"} passed without discrepancies. Click “Show details” if you would like to inspect them.
            </p>
          )}
        </section>
      )}
      {/* Evidence Explorer & Human OCR Correction (Loop 2) */}
      {auditResult.findings.length > 0 && (
        <section className="results-group" style={{ marginTop: "24px", borderTop: "1px solid var(--sand, #C9B99A)", paddingTop: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "12px", flexWrap: "wrap" }}>
            <h2 className="group-heading" style={{ margin: 0 }}>Evidence Explorer</h2>
            <select
              aria-label="Select finding to inspect"
              value={exploredRuleId || ""}
              onChange={(e) => setExploredRuleId(e.target.value)}
              style={{ padding: "6px 8px", border: "1px solid var(--stone, #A69A84)", borderRadius: "4px", fontSize: "0.875rem" }}
            >
              {auditResult.findings.map((f) => (
                <option key={f.rule_id} value={f.rule_id}>
                  [{f.status}] {f.rule_id} — {f.field}
                </option>
              ))}
            </select>
          </div>
          <EvidenceExplorerPanel
            finding={auditResult.findings.find((f) => f.rule_id === exploredRuleId) || auditResult.findings[0] || null}
            corrections={humanCorrections}
            findingIndex={Math.max(0, auditResult.findings.findIndex((f) => f.rule_id === (exploredRuleId || auditResult.findings[0]?.rule_id)))}
            totalFindings={auditResult.findings.length}
            onPrevFinding={() => {
              const idx = Math.max(0, auditResult.findings.findIndex((f) => f.rule_id === (exploredRuleId || auditResult.findings[0]?.rule_id)));
              if (idx > 0) setExploredRuleId(auditResult.findings[idx - 1].rule_id);
            }}
            onNextFinding={() => {
              const idx = Math.max(0, auditResult.findings.findIndex((f) => f.rule_id === (exploredRuleId || auditResult.findings[0]?.rule_id)));
              if (idx < auditResult.findings.length - 1) setExploredRuleId(auditResult.findings[idx + 1].rule_id);
            }}
            onInspectEvidence={(ruleId, ev: EvidenceProvenanceDTO) => {
              const matched = evidenceItems.find(
                (item) => item.ruleId === ruleId && item.documentType === ev.document_type
              );
              onInspectDocument(ruleId, matched);
            }}
            onCorrectField={
              onRecordCorrection
                ? (docType, fieldName, currentSnippet) =>
                    setCorrectionDraft({ docType, fieldName, original: currentSnippet, value: "" })
                : undefined
            }
          />
          {correctionDraft && onRecordCorrection && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!correctionDraft.value.trim()) return;
                onRecordCorrection(
                  correctionDraft.docType,
                  correctionDraft.fieldName,
                  correctionDraft.original,
                  correctionDraft.value.trim()
                );
                setCorrectionDraft(null);
              }}
              style={{ marginTop: "10px", padding: "10px", border: "1px solid var(--brass, #B08A55)", borderRadius: "4px", display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}
            >
              <span style={{ fontSize: "0.85rem" }}>
                Correct <strong>{correctionDraft.docType}.{correctionDraft.fieldName}</strong> (Original OCR preserved):
              </span>
              <input
                type="text"
                value={correctionDraft.value}
                onChange={(e) => setCorrectionDraft({ ...correctionDraft, value: e.target.value })}
                placeholder="Enter corrected value..."
                aria-label="Corrected value"
                style={{ padding: "5px 8px", border: "1px solid var(--stone, #A69A84)", borderRadius: "4px", flex: "1 1 180px" }}
              />
              <button type="submit" className="btn btn-primary btn-sm">Save correction</button>
              <button type="button" className="btn btn-text btn-sm" onClick={() => setCorrectionDraft(null)}>Cancel</button>
            </form>
          )}
        </section>
      )}

      {/* Document Quality & Expiry Assistant (Loop 2) */}
      {qualityAndExpiry && qualityAndExpiry.length > 0 && (
        <section className="results-group" style={{ marginTop: "24px", borderTop: "1px solid var(--sand, #C9B99A)", paddingTop: "16px" }}>
          <h2 className="group-heading">Document Quality &amp; Expiry</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "8px" }}>
            {qualityAndExpiry.map((item, idx) => (
              <li key={`${item.quality.document_type}-${idx}`} style={{ border: "1px solid var(--stone, #A69A84)", borderRadius: "4px", padding: "8px 12px", fontSize: "0.875rem" }}>
                <strong>{item.quality.document_type}</strong> · Quality: <span style={{ fontFamily: "var(--font-mono, monospace)" }}>{item.quality.quality_grade}</span>
                {item.expiry.expiry_status !== "NOT_PRESENT" && (
                  <> · Validity: <span style={{ fontFamily: "var(--font-mono, monospace)" }}>{item.expiry.expiry_status}</span> ({item.expiry.reason})</>
                )}
              </li>
            ))}
          </ul>
          {readinessSummary && (
            <p className="support-copy" style={{ marginTop: "10px", fontSize: "0.82rem" }}>
              {readinessSummary.disclaimer}
            </p>
          )}
        </section>
      )}

      {/* Evidence Graph & Audit Run History (B6 / B7) */}
      {(evidenceGraph || (auditHistory && auditHistory.length > 0)) && (
        <section className="results-group" style={{ marginTop: "24px", borderTop: "1px solid var(--sand, #C9B99A)", paddingTop: "16px" }}>
          <h2 className="group-heading">Evidence Traceability &amp; Audit History</h2>
          {evidenceGraph && (
            <div style={{ fontSize: "0.875rem", marginBottom: "12px", fontFamily: "var(--font-mono, monospace)" }}>
              Graph Run: {evidenceGraph.run_id} · Nodes: {evidenceGraph.nodes.length} · Edges: {evidenceGraph.edges.length} (
              {Object.entries(evidenceGraph.edge_counts).map(([k, v]) => `${k}:${v}`).join(", ")})
            </div>
          )}
          {auditHistory && auditHistory.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "8px" }}>
              {auditHistory.map((run) => (
                <li
                  key={run.run_id}
                  style={{
                    border: "1px solid var(--stone, #A69A84)",
                    borderRadius: "4px",
                    padding: "8px 12px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "0.875rem"
                  }}
                >
                  <span>
                    <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{run.run_id}</strong>{" "}
                    [{run.status}] · {run.overall_status} ({run.readiness_score}/100)
                    {run.replacement_event ? ` · Replaced ${run.replacement_event.slot}` : ""}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono, monospace)", opacity: 0.75 }}>{run.as_of}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
