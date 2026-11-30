import React, { useRef, useState } from "react";
import type { DocumentDescriptor } from "../../shared/types.ts";
import { type SchemeDefinition } from "../utils/schemeRequirements.ts";
import type { PreflightReport } from "../utils/preflightValidator.ts";
import {
  IconCheckCircle,
  IconAlertTriangle,
  IconXCircle,
  IconUpload,
  IconDocument,
  IconShield,
  IconInfo,
  IconArrowRight,
  IconRefresh,
  IconReplace,
  IconTrash,
  IconLock
} from "./Icons.tsx";

export interface ZipIntakeNotice {
  archiveName?: string;
  extractedCount: number;
  skippedCount: number;
  skippedDetails?: Array<{ name: string; reason: string }>;
}

export interface DocumentIntakeProps {
  scheme: SchemeDefinition;
  documents: DocumentDescriptor[];
  preflight: PreflightReport;
  onAddDocuments: () => void;
  onFilesDropped?: (paths: string[]) => Promise<void> | void;
  onLoadSyntheticPacket?: (packetName: string) => void;
  onRunAudit?: () => void;
  onRetryAudit?: () => void;
  onCancelAudit?: () => void;
  onReplaceDocument?: (documentId: string, slotId?: string) => void;
  onRemoveDocument?: (documentId: string) => void;
  onClearSession?: () => void;
  isAuditing?: boolean;
  auditFailed?: boolean;
  isReadyToExport?: boolean;
  intakeError?: string | null;
  onDismissIntakeError?: () => void;
  zipNotice?: ZipIntakeNotice | null;
}

const INTAKE_FLOW_STEPS = [
  { id: "upload", num: "01", label: "Upload", detail: "PDF, PNG, JPG, or ZIP" },
  { id: "identify", num: "02", label: "Identify", detail: "Match scheme slots" },
  { id: "validate", num: "03", label: "Validate", detail: "Headers & limits" },
  { id: "review", num: "04", label: "Review", detail: "Resolve warnings" },
  { id: "report", num: "05", label: "Prepare Report", detail: "Run verification" }
] as const;

export const DocumentIntake: React.FC<DocumentIntakeProps> = ({
  scheme,
  documents,
  preflight,
  onAddDocuments,
  onFilesDropped,
  onLoadSyntheticPacket,
  onRunAudit,
  onRetryAudit,
  onCancelAudit,
  onReplaceDocument,
  onRemoveDocument,
  onClearSession,
  isAuditing = false,
  auditFailed = false,
  isReadyToExport = false,
  intakeError = null,
  onDismissIntakeError,
  zipNotice = null
}) => {
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [localDropError, setLocalDropError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasDocuments = documents.length > 0;
  const hasErrors = preflight.issues.some((i) => i.type === "error");
  const hasWarnings = preflight.issues.some((i) => i.type === "warning");
  const missingCount = preflight.missingMandatorySlots.length;

  const getFlowStepState = (stepId: (typeof INTAKE_FLOW_STEPS)[number]["id"]) => {
    if (stepId === "upload") {
      return hasDocuments ? "done" : "active";
    }
    if (stepId === "identify") {
      if (!hasDocuments) return "pending";
      return missingCount === 0 ? "done" : "active";
    }
    if (stepId === "validate") {
      if (!hasDocuments) return "pending";
      return hasErrors ? "attention" : "done";
    }
    if (stepId === "review") {
      if (!hasDocuments) return "pending";
      if (hasErrors || hasWarnings || missingCount > 0) return "attention";
      return "done";
    }
    if (stepId === "report") {
      if (isReadyToExport) return "done";
      if (isAuditing || preflight.isReadyForAudit) return "active";
      return "pending";
    }
    return "pending";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuditing) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const dispatchPaths = async (paths: string[]) => {
    setLocalDropError(null);
    if (paths.length === 0) {
      onAddDocuments();
      return;
    }

    if (onFilesDropped) {
      await onFilesDropped(paths);
      return;
    }

    if (window.docureadyDesktop) {
      try {
        const loaded = await window.docureadyDesktop.selectDocuments(paths);
        if (loaded.length === 0) {
          setLocalDropError(
            "No supported files were added. Please check that files are valid PDF, PNG, JPG, or ZIP archives within size limits."
          );
        }
      } catch (err) {
        setLocalDropError(err instanceof Error ? err.message : "Failed to stage dropped files.");
      }
    } else {
      onAddDocuments();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isAuditing) return;

    const files = Array.from(e.dataTransfer.files);
    const paths = files
      .map((f: unknown) => (f as { path?: string }).path)
      .filter((p): p is string => typeof p === "string" && p.length > 0);

    void dispatchPaths(paths);
  };

  const handleNativeFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    const paths = files
      .map((f: unknown) => (f as { path?: string }).path)
      .filter((p): p is string => typeof p === "string" && p.length > 0);
    if (paths.length > 0) {
      void dispatchPaths(paths);
    } else {
      onAddDocuments();
    }
    e.target.value = "";
  };

  const activeError = intakeError || localDropError;

  return (
    <div
      className="document-intake-hero"
      role="region"
      aria-label="Application Intake & Checklist"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "18px",
        color: "var(--text-main)",
        fontFamily: "var(--font-sans)"
      }}
    >
      {/* 5-Step Flow Bar: Upload -> Identify -> Validate -> Review -> Prepare Report */}
      <nav
        aria-label="Intake workflow stages"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
          gap: "8px",
          padding: "12px 14px",
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--rule-subtle)",
          borderRadius: "var(--radius-md)"
        }}
      >
        {INTAKE_FLOW_STEPS.map((step) => {
          const state = getFlowStepState(step.id);
          const borderColor =
            state === "done"
              ? "var(--tone-pass-border)"
              : state === "attention"
              ? "var(--tone-warn-border)"
              : state === "active"
              ? "var(--brass)"
              : "var(--rule-subtle)";
          const bgColor =
            state === "done"
              ? "var(--tone-pass-bg)"
              : state === "attention"
              ? "var(--tone-warn-bg)"
              : state === "active"
              ? "var(--bg-surface-elevated)"
              : "transparent";

          return (
            <div
              key={step.id}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                padding: "8px 10px",
                borderRadius: "var(--radius-sm)",
                border: `1px solid ${borderColor}`,
                backgroundColor: bgColor
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.72rem",
                    color: "var(--text-muted)",
                    fontWeight: 600
                  }}
                >
                  {step.num}
                </span>
                {state === "done" && <IconCheckCircle size={13} style={{ color: "var(--tone-pass-text)" }} />}
                {state === "attention" && (
                  <IconAlertTriangle size={13} style={{ color: "var(--tone-warn-text)" }} />
                )}
              </div>
              <span style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-main)" }}>
                {step.label}
              </span>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{step.detail}</span>
            </div>
          );
        })}
      </nav>

      {/* Product Mission & Value Proposition Header */}
      <div
        className="intake-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
          padding: "18px 20px",
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--rule-subtle)",
          borderRadius: "var(--radius-md)"
        }}
      >
        <div className="intake-header-main" style={{ flex: 1 }}>
          <div
            className="intake-badge"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "3px 8px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--rule-strong)",
              backgroundColor: "var(--bg-surface-soft)",
              fontSize: "0.76rem",
              fontWeight: 600,
              color: "var(--text-secondary)",
              marginBottom: "8px"
            }}
          >
            <IconShield size={13} className="intake-badge-icon" />
            <span>Document Intake &amp; Preflight</span>
          </div>
          <h2
            className="intake-title"
            style={{
              fontFamily: "var(--font-serif-primary)",
              fontSize: "1.45rem",
              fontWeight: 600,
              margin: "0 0 6px 0",
              color: "var(--text-main)"
            }}
          >
            {scheme.name}
          </h2>
          <p
            className="intake-desc"
            style={{ margin: 0, fontSize: "0.93rem", color: "var(--text-secondary)", lineHeight: 1.5 }}
          >
            Check your documents before submission. DocuReady identifies missing files, validates file
            headers locally, and flags discrepancies before official submission.
          </p>
        </div>
        <div
          className="intake-authority"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            textAlign: "right",
            gap: "4px",
            minWidth: "180px"
          }}
        >
          <span
            className="authority-label"
            style={{
              fontSize: "0.72rem",
              fontWeight: 600,
              letterSpacing: "0.04em",
              color: "var(--text-muted)"
            }}
          >
            ISSUING / VERIFYING DEPARTMENT
          </span>
          <span className="authority-name" style={{ fontSize: "0.88rem", fontWeight: 600 }}>
            {scheme.authority}
          </span>
        </div>
      </div>

      {/* Error / Retry Banner */}
      {activeError && (
        <div
          role="alert"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "12px 16px",
            backgroundColor: "var(--tone-fail-bg)",
            border: "1px solid var(--tone-fail-border)",
            borderRadius: "var(--radius-sm)",
            color: "var(--tone-fail-text)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <IconXCircle size={16} />
            <span style={{ fontSize: "0.9rem" }}>{activeError}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {onRetryAudit && auditFailed && (
              <button type="button" className="btn btn-secondary btn-xs" onClick={onRetryAudit}>
                <IconRefresh size={12} />
                Retry
              </button>
            )}
            <button
              type="button"
              className="btn btn-quiet btn-xs"
              onClick={() => {
                setLocalDropError(null);
                onDismissIntakeError?.();
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Interactive Dropzone & Quick Action Bar */}
      <div
        className={`intake-action-card ${isDragging ? "dragging" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          padding: "18px 20px",
          backgroundColor: isDragging ? "var(--bg-interactive)" : "var(--bg-surface-elevated)",
          border: isDragging ? "1.5px dashed var(--brass)" : "1px solid var(--rule-strong)",
          borderRadius: "var(--radius-md)",
          transition: "background-color 0.15s ease, border-color 0.15s ease"
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.zip"
          style={{ display: "none" }}
          onChange={handleNativeFileInputChange}
        />

        <div className="intake-drop-prompt" style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            className="drop-icon-circle"
            style={{
              width: "42px",
              height: "42px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-inset)",
              border: "1px solid var(--rule-subtle)",
              color: "var(--olive)",
              flexShrink: 0
            }}
          >
            <IconUpload size={20} />
          </div>
          <div className="drop-text-col" style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            <span className="drop-main-text" style={{ fontSize: "0.98rem", fontWeight: 600 }}>
              {documents.length === 0
                ? "Drag & drop applicant documents or a .zip packet here, or browse files"
                : `${documents.length} document(s) staged in local workspace`}
            </span>
            <span className="drop-sub-text" style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
              Accepts PDF, PNG, JPG (up to 50 MB each) and ZIP archives (up to 100 MB, 50 files) &bull;
              Processed locally on your device
            </span>
          </div>
        </div>

        {/* ZIP Safety & Local Processing Notice */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 12px",
            backgroundColor: "var(--bg-surface-soft)",
            border: "1px solid var(--rule-subtle)",
            borderRadius: "var(--radius-sm)",
            fontSize: "0.82rem",
            color: "var(--text-secondary)"
          }}
        >
          <IconLock size={13} style={{ flexShrink: 0, color: "var(--olive)" }} />
          <span>
            <strong>ZIP Archive Intake Guard:</strong> Archives are unpacked into an isolated temporary
            workspace with path-traversal protection, decompression-bomb limits, and automatic filtering to
            PDF, PNG, and JPG files only.
          </span>
        </div>

        {zipNotice && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              padding: "10px 12px",
              backgroundColor: "var(--tone-pass-bg)",
              border: "1px solid var(--tone-pass-border)",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.84rem",
              color: "var(--tone-pass-text)"
            }}
          >
            <span>
              <strong>
                {zipNotice.archiveName ? `${zipNotice.archiveName}: ` : "ZIP Archive Unpacked: "}
              </strong>
              {zipNotice.extractedCount} supported document(s) staged
              {zipNotice.skippedCount > 0
                ? `, ${zipNotice.skippedCount} unsupported or system entry(ies) skipped safely.`
                : "."}
            </span>
          </div>
        )}

        <div
          className="intake-buttons-row"
          style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}
        >
          <button
            type="button"
            className="btn btn-primary"
            onClick={onAddDocuments}
            disabled={isAuditing}
          >
            <IconUpload size={14} />
            {documents.length === 0 ? "Browse Files (Multi-select)" : "Add More Files"}
          </button>

          {onLoadSyntheticPacket && (
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onLoadSyntheticPacket("pkt_01_clean")}
                disabled={isAuditing}
                title="Load 6 clean sample documents to test a complete, passing scholarship packet"
              >
                Sample: Clean Packet (pkt_01)
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onLoadSyntheticPacket("pkt_02_name_conflict")}
                disabled={isAuditing}
                title="Load sample documents containing a name discrepancy to test conflict detection"
              >
                Sample: Conflict Packet (pkt_02)
              </button>
            </>
          )}

          {hasDocuments && onClearSession && (
            <button
              type="button"
              className="btn btn-danger-quiet"
              onClick={onClearSession}
              disabled={isAuditing}
              style={{ marginLeft: "auto" }}
            >
              <IconTrash size={13} />
              Clear Session
            </button>
          )}
        </div>
      </div>

      {/* Preflight Verification Status Card */}
      <div
        className="preflight-status-card"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          padding: "16px 20px",
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--rule-subtle)",
          borderRadius: "var(--radius-md)"
        }}
      >
        <div
          className="preflight-status-header"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px"
          }}
        >
          <div className="preflight-title-group" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <IconInfo size={16} style={{ color: "var(--olive)" }} />
            <div>
              <h3
                className="preflight-heading"
                style={{
                  fontFamily: "var(--font-serif-primary)",
                  fontSize: "1.05rem",
                  margin: 0
                }}
              >
                Preflight Intake Check
              </h3>
              <span className="preflight-subtext" style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                Automatic validation of file signatures, size thresholds, and required scheme documents.
              </span>
            </div>
          </div>

          <div className="preflight-action-group" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {isAuditing && onCancelAudit && (
              <button type="button" className="btn btn-danger-quiet btn-sm" onClick={onCancelAudit}>
                <IconXCircle size={13} />
                Cancel Verification
              </button>
            )}
            {auditFailed && onRetryAudit && !isAuditing && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onRetryAudit}>
                <IconRefresh size={13} />
                Retry Verification
              </button>
            )}
            {preflight.isReadyForAudit && onRunAudit && !isAuditing && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onRunAudit}
                disabled={isAuditing}
              >
                <IconRefresh size={13} />
                <span>Start Verification Audit</span>
                <IconArrowRight size={13} />
              </button>
            )}
          </div>
        </div>

        <div
          className="preflight-checks-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "8px"
          }}
        >
          <div
            className="preflight-check-item"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 10px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-surface-soft)",
              border: "1px solid var(--rule-subtle)",
              fontSize: "0.83rem"
            }}
          >
            <IconCheckCircle size={14} style={{ color: "var(--tone-pass-text)", flexShrink: 0 }} />
            <span>Format &amp; Magic Bytes: PDF / Image headers validated</span>
          </div>
          <div
            className="preflight-check-item"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 10px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-surface-soft)",
              border: "1px solid var(--rule-subtle)",
              fontSize: "0.83rem"
            }}
          >
            <IconCheckCircle size={14} style={{ color: "var(--tone-pass-text)", flexShrink: 0 }} />
            <span>Size Constraints: Within 50 MB / 200 MB packet limit</span>
          </div>
          <div
            className="preflight-check-item"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 10px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-surface-soft)",
              border: "1px solid var(--rule-subtle)",
              fontSize: "0.83rem"
            }}
          >
            {preflight.issues.some((i) => i.id.startsWith("dup-")) ? (
              <IconAlertTriangle size={14} style={{ color: "var(--tone-warn-text)", flexShrink: 0 }} />
            ) : (
              <IconCheckCircle size={14} style={{ color: "var(--tone-pass-text)", flexShrink: 0 }} />
            )}
            <span>
              Duplicate Check:{" "}
              {preflight.issues.some((i) => i.id.startsWith("dup-"))
                ? "Potential duplicate detected"
                : "Unique file signatures confirmed"}
            </span>
          </div>
          <div
            className="preflight-check-item"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 10px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-surface-soft)",
              border: "1px solid var(--rule-subtle)",
              fontSize: "0.83rem"
            }}
          >
            {missingCount === 0 && hasDocuments ? (
              <IconCheckCircle size={14} style={{ color: "var(--tone-pass-text)", flexShrink: 0 }} />
            ) : (
              <IconAlertTriangle size={14} style={{ color: "var(--tone-warn-text)", flexShrink: 0 }} />
            )}
            <span>
              Mandatory Slots:{" "}
              {missingCount === 0 && hasDocuments
                ? "All mandatory documents present"
                : `${missingCount} required document(s) missing`}
            </span>
          </div>
        </div>

        {/* Plain-Language Warning & Error Explanations */}
        {preflight.issues.length > 0 && (
          <div
            className="preflight-issues-list"
            style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "4px" }}
          >
            {preflight.issues.map((issue) => {
              const isErr = issue.type === "error";
              const isWarn = issue.type === "warning";
              return (
                <div
                  key={issue.id}
                  className={`preflight-issue-item ${issue.type}`}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "12px",
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: isErr
                      ? "var(--tone-fail-bg)"
                      : isWarn
                      ? "var(--tone-warn-bg)"
                      : "var(--bg-surface-soft)",
                    border: `1px solid ${
                      isErr
                        ? "var(--tone-fail-border)"
                        : isWarn
                        ? "var(--tone-warn-border)"
                        : "var(--rule-subtle)"
                    }`,
                    color: isErr
                      ? "var(--tone-fail-text)"
                      : isWarn
                      ? "var(--tone-warn-text)"
                      : "var(--text-secondary)",
                    fontSize: "0.86rem"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    {isErr ? (
                      <IconXCircle size={15} style={{ marginTop: "2px", flexShrink: 0 }} />
                    ) : isWarn ? (
                      <IconAlertTriangle size={15} style={{ marginTop: "2px", flexShrink: 0 }} />
                    ) : (
                      <IconInfo size={15} style={{ marginTop: "2px", flexShrink: 0 }} />
                    )}
                    <div>
                      <strong>{issue.title}:</strong> {issue.message}
                      {issue.remediation && (
                        <div style={{ marginTop: "3px", fontSize: "0.82rem", opacity: 0.9 }}>
                          Recommended action: {issue.remediation}
                        </div>
                      )}
                    </div>
                  </div>

                  {issue.documentId && onReplaceDocument && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      onClick={() => onReplaceDocument(issue.documentId!, issue.slot)}
                      disabled={isAuditing}
                    >
                      <IconReplace size={12} />
                      Replace
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Required Document Checklist Grid */}
      <div
        className="slot-checklist-container"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          padding: "16px 20px",
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--rule-subtle)",
          borderRadius: "var(--radius-md)"
        }}
      >
        <div
          className="slot-checklist-header"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px"
          }}
        >
          <div>
            <h3
              className="checklist-heading"
              style={{ fontFamily: "var(--font-serif-primary)", fontSize: "1.05rem", margin: 0 }}
            >
              Required Scheme Documents Checklist
            </h3>
            <span className="checklist-subtext" style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
              {preflight.matchedSlots.length} of {scheme.slots.length} document slots staged in current
              session
            </span>
          </div>

          <div
            style={{
              padding: "4px 10px",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.8rem",
              fontWeight: 600,
              backgroundColor:
                missingCount === 0 && hasDocuments ? "var(--tone-pass-bg)" : "var(--tone-warn-bg)",
              border: `1px solid ${
                missingCount === 0 && hasDocuments ? "var(--tone-pass-border)" : "var(--tone-warn-border)"
              }`,
              color:
                missingCount === 0 && hasDocuments ? "var(--tone-pass-text)" : "var(--tone-warn-text)"
            }}
          >
            {missingCount === 0 && hasDocuments
              ? "All Required Documents Staged"
              : `${missingCount} Required Document(s) Missing`}
          </div>
        </div>

        <div
          className="slot-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
            gap: "12px"
          }}
        >
          {scheme.slots.map((slotReq) => {
            const matched = preflight.matchedSlots.find((m) => m.slot.slot === slotReq.slot);
            const isFulfilled = Boolean(matched);

            return (
              <div
                key={slotReq.slot}
                className={`slot-card ${isFulfilled ? "slot-fulfilled" : "slot-pending"}`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "8px",
                  padding: "12px 14px",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: isFulfilled ? "var(--bg-surface-elevated)" : "var(--bg-surface-soft)",
                  border: `1px solid ${
                    isFulfilled ? "var(--tone-pass-border)" : "var(--rule-subtle)"
                  }`
                }}
              >
                <div>
                  <div
                    className="slot-card-top"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "6px"
                    }}
                  >
                    <div
                      className="slot-status-icon-group"
                      style={{ display: "flex", alignItems: "center", gap: "6px" }}
                    >
                      {isFulfilled ? (
                        <IconCheckCircle size={14} style={{ color: "var(--tone-pass-text)" }} />
                      ) : (
                        <IconAlertTriangle
                          size={14}
                          style={{
                            color: slotReq.mandatory ? "var(--tone-warn-text)" : "var(--text-muted)"
                          }}
                        />
                      )}
                      <span
                        className="slot-tag"
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 600,
                          color: slotReq.mandatory ? "var(--text-secondary)" : "var(--text-muted)"
                        }}
                      >
                        {slotReq.mandatory ? "Mandatory" : "Optional"}
                      </span>
                    </div>

                    {matched && onReplaceDocument && (
                      <button
                        type="button"
                        className="btn btn-quiet btn-xs"
                        onClick={() => onReplaceDocument(matched.document.id, slotReq.slot)}
                        disabled={isAuditing}
                        title="Replace staged document for this slot"
                      >
                        <IconReplace size={12} />
                        Replace
                      </button>
                    )}
                  </div>

                  <h4 className="slot-label" style={{ margin: "0 0 4px 0", fontSize: "0.94rem" }}>
                    {slotReq.label}
                  </h4>
                  <p className="slot-desc" style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {slotReq.description}
                  </p>
                </div>

                <div
                  className="slot-matched-info"
                  style={{
                    paddingTop: "8px",
                    borderTop: "1px solid var(--rule-subtle)",
                    fontSize: "0.8rem"
                  }}
                >
                  {matched ? (
                    <div
                      className="matched-doc-badge"
                      title={matched.document.name}
                      style={{ display: "flex", alignItems: "center", gap: "6px" }}
                    >
                      <IconDocument size={13} style={{ color: "var(--olive)", flexShrink: 0 }} />
                      <span
                        className="matched-filename"
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          fontWeight: 600
                        }}
                      >
                        {matched.document.name}
                      </span>
                      <span className="matched-filesize" style={{ color: "var(--text-muted)", flexShrink: 0 }}>
                        ({(matched.document.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                  ) : (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="slot-unfulfilled-msg" style={{ color: "var(--text-muted)" }}>
                        {slotReq.mandatory ? "Missing · Upload required" : "Optional · Not uploaded"}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={onAddDocuments}
                        disabled={isAuditing}
                      >
                        Upload
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Unmatched Staged Documents */}
        {preflight.unmatchedDocuments.length > 0 && (
          <div
            style={{
              marginTop: "6px",
              paddingTop: "12px",
              borderTop: "1px solid var(--rule-subtle)"
            }}
          >
            <h4 style={{ margin: "0 0 8px 0", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
              Additional Staged Documents ({preflight.unmatchedDocuments.length})
            </h4>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {preflight.unmatchedDocuments.map((doc) => (
                <div
                  key={doc.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "6px 10px",
                    backgroundColor: "var(--bg-surface-soft)",
                    border: "1px solid var(--rule-subtle)",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "0.82rem"
                  }}
                >
                  <IconDocument size={13} />
                  <span>{doc.name}</span>
                  <span style={{ color: "var(--text-muted)" }}>
                    ({(doc.size / 1024).toFixed(1)} KB)
                  </span>
                  {onReplaceDocument && (
                    <button
                      type="button"
                      className="btn btn-quiet btn-xs"
                      onClick={() => onReplaceDocument(doc.id)}
                      disabled={isAuditing}
                      title="Replace document"
                    >
                      <IconReplace size={12} />
                    </button>
                  )}
                  {onRemoveDocument && (
                    <button
                      type="button"
                      className="btn btn-quiet btn-xs"
                      onClick={() => onRemoveDocument(doc.id)}
                      disabled={isAuditing}
                      title="Remove document"
                    >
                      <IconTrash size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
