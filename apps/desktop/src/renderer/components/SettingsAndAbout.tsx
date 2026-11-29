import React, { useState } from "react";
import type { DiagnosticReport, EngineHealth } from "../../shared/types.ts";
import {
  DocuReadyArchivalLogo,
  IconAlertTriangle,
  IconCheckCircle,
  IconMoon,
  IconRefresh,
  IconShield,
  IconSun,
  IconXCircle
} from "./Icons.tsx";

export type ThemePreference = "light" | "dark" | "system";
export type UiLanguage = "en" | "hi" | "or";

export const UI_LANGUAGE_STORAGE_KEY = "docuready.uiLanguage";

export const UI_LANGUAGES: ReadonlyArray<{
  code: UiLanguage;
  label: string;
  nativeLabel: string;
}> = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी (Hindi)" },
  { code: "or", label: "Odia", nativeLabel: "ଓଡ଼ିଆ (Odia)" }
];

export const PRIVACY_NOTICE =
  "Local Processing · Ephemeral Workspace. Uploaded packet files stay in ephemeral local session storage and are never transmitted to external servers.";

export const DISTRIBUTION_LICENSING_NOTICE =
  "Distribution & Licensing Notice (C-LIC-01): PyMuPDF AGPLv3 distribution clearance is currently open. Internal qualification builds are not legally cleared for public distribution.";

export function isUiLanguage(value: unknown): value is UiLanguage {
  return value === "en" || value === "hi" || value === "or";
}

export function getStoredUiLanguage(): UiLanguage {
  try {
    if (typeof localStorage === "undefined") return "en";
    const stored = localStorage.getItem(UI_LANGUAGE_STORAGE_KEY);
    return isUiLanguage(stored) ? stored : "en";
  } catch {
    return "en";
  }
}

export function setStoredUiLanguage(language: UiLanguage): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

function sanitizeToken(value: string | undefined): string {
  if (!value) return "unavailable";
  // Strip any directory separators to guarantee zero raw user/host paths leak
  const parts = value.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] || "unavailable";
}

export interface SafeDiagnosticsSummary {
  sidecarStatus: "healthy" | "unhealthy" | "unavailable";
  sidecarLabel: string;
  sidecarMode: string;
  ocrAvailable: boolean;
  ocrLabel: string;
  ocrLanguages: string[];
  workspaceStatus: "healthy" | "degraded" | "error" | "unknown";
  workspaceLabel: string;
  staleWorkspacesCleaned: number;
  activeWorkspacesCount: number;
  recoverySteps: string[];
}

export function buildSafeDiagnosticsSummary(
  report?: DiagnosticReport | null,
  health?: EngineHealth | null
): SafeDiagnosticsSummary {
  const sidecarStatus: SafeDiagnosticsSummary["sidecarStatus"] = report
    ? report.resourceStatus.sidecarExecutableFound && (!health || health.ok)
      ? "healthy"
      : "unhealthy"
    : health
      ? health.ok && health.status === "healthy"
        ? "healthy"
        : "unhealthy"
      : "unavailable";

  const sidecarMode = report
    ? report.sidecarType === "packaged_binary"
      ? "Bundled sidecar"
      : "Python sidecar"
    : health
      ? sanitizeToken(health.sidecar)
      : "Not connected";

  const sidecarLabel =
    sidecarStatus === "healthy"
      ? `Healthy (${sidecarMode})`
      : sidecarStatus === "unhealthy"
        ? `Attention needed (${sidecarMode})`
        : "Sidecar status unavailable";

  const ocrAvailable = Boolean(report?.ocrAvailable ?? health?.ocrAvailable);
  const ocrLanguages = (report?.ocrLanguages ?? health?.ocrLanguages ?? []).filter(
    (lang) => typeof lang === "string" && !lang.includes("/") && !lang.includes("\\")
  );
  const ocrVersion = sanitizeToken(report?.tesseractVersion ?? health?.tesseractVersion);
  const ocrLabel = ocrAvailable
    ? `Available (${ocrVersion !== "unavailable" ? ocrVersion : "Tesseract"})`
    : "Unavailable (text-layer PDF checks only)";

  const workspaceStatus: SafeDiagnosticsSummary["workspaceStatus"] =
    report?.workspaceHealth?.status ?? "unknown";
  const staleWorkspacesCleaned = report?.workspaceHealth?.staleWorkspacesCleaned ?? 0;
  const activeWorkspacesCount = report?.workspaceHealth?.activeWorkspacesCount ?? 0;

  const workspaceLabel =
    workspaceStatus === "healthy"
      ? `Healthy (${activeWorkspacesCount} active, ${staleWorkspacesCleaned} stale cleaned)`
      : workspaceStatus === "degraded"
        ? `Degraded (${activeWorkspacesCount} active, ${staleWorkspacesCleaned} stale cleaned)`
        : workspaceStatus === "error"
          ? "Workspace cleanup error"
          : "Pending inspection";

  const recoverySteps: string[] = [];
  if (sidecarStatus !== "healthy") {
    recoverySteps.push(
      "Restart DocuReady or verify the local sidecar executable in the application resources folder."
    );
  }
  if (!ocrAvailable) {
    recoverySteps.push(
      "OCR engine is unavailable. Scanned images require Tesseract and tessdata language packs (eng, hin, ori)."
    );
  }
  if (workspaceStatus === "degraded" || workspaceStatus === "error") {
    recoverySteps.push(
      "Clear the current session to purge stale temporary workspaces before starting a new check."
    );
  }

  return {
    sidecarStatus,
    sidecarLabel,
    sidecarMode,
    ocrAvailable,
    ocrLabel,
    ocrLanguages,
    workspaceStatus,
    workspaceLabel,
    staleWorkspacesCleaned,
    activeWorkspacesCount,
    recoverySteps
  };
}

export interface DiagnosticsPanelProps {
  diagnosticReport?: DiagnosticReport | null;
  engineHealth?: EngineHealth | null;
  onRefreshDiagnostics?: () => void;
}

export const DiagnosticsPanel: React.FC<DiagnosticsPanelProps> = ({
  diagnosticReport,
  engineHealth,
  onRefreshDiagnostics
}) => {
  const summary = buildSafeDiagnosticsSummary(diagnosticReport, engineHealth);

  return (
    <div
      className="diagnostics-panel"
      style={{
        padding: "10px 12px",
        backgroundColor: "var(--bg-canvas)",
        border: "1px solid var(--rule-subtle)",
        borderRadius: "var(--radius-sm)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "0.78rem"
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
        <span style={{ fontWeight: 600, color: "var(--text-main)" }}>
          Local Diagnostics &amp; Recovery
        </span>
        {onRefreshDiagnostics && (
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={onRefreshDiagnostics}
            title="Refresh local diagnostics"
            style={{ padding: "2px 6px", fontSize: "0.72rem" }}
          >
            <IconRefresh size={12} /> Refresh
          </button>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "5px", color: "var(--text-secondary)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {summary.sidecarStatus === "healthy" ? (
            <IconCheckCircle size={13} style={{ color: "var(--tone-pass-text)", flexShrink: 0 }} />
          ) : (
            <IconXCircle size={13} style={{ color: "var(--tone-fail-text)", flexShrink: 0 }} />
          )}
          <span>
            <strong>Sidecar:</strong> {summary.sidecarLabel}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {summary.ocrAvailable ? (
            <IconCheckCircle size={13} style={{ color: "var(--tone-pass-text)", flexShrink: 0 }} />
          ) : (
            <IconAlertTriangle size={13} style={{ color: "var(--tone-warn-text)", flexShrink: 0 }} />
          )}
          <span>
            <strong>OCR:</strong> {summary.ocrLabel}
            {summary.ocrLanguages.length > 0 ? ` [${summary.ocrLanguages.join(", ")}]` : ""}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {summary.workspaceStatus === "healthy" || summary.workspaceStatus === "unknown" ? (
            <IconCheckCircle size={13} style={{ color: "var(--tone-pass-text)", flexShrink: 0 }} />
          ) : (
            <IconAlertTriangle size={13} style={{ color: "var(--tone-warn-text)", flexShrink: 0 }} />
          )}
          <span>
            <strong>Workspace:</strong> {summary.workspaceLabel}
          </span>
        </div>
      </div>

      {summary.recoverySteps.length > 0 && (
        <div
          style={{
            padding: "8px",
            backgroundColor: "var(--tone-warn-bg)",
            border: "1px solid var(--tone-warn-border)",
            borderRadius: "var(--radius-sm)",
            color: "var(--tone-warn-text)"
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: "4px" }}>Recovery Guidance</div>
          <ul style={{ margin: 0, paddingLeft: "16px", display: "flex", flexDirection: "column", gap: "3px" }}>
            {summary.recoverySteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
        Zero-PII summary: no applicant data or raw file paths are recorded.
      </div>
    </div>
  );
};

export interface SettingsDropdownProps {
  isOpen: boolean;
  themePreference: ThemePreference;
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
  uiLanguage?: UiLanguage;
  diagnosticReport?: DiagnosticReport | null;
  engineHealth?: EngineHealth | null;
  onChangeTheme: (theme: ThemePreference) => void;
  onChangeLanguage?: (language: UiLanguage) => void;
  onToggleReducedMotion: () => void;
  onToggleSidebar: () => void;
  onRefreshDiagnostics?: () => void;
  onOpenAbout: () => void;
  onClose: () => void;
}

export const SettingsDropdown: React.FC<SettingsDropdownProps> = ({
  isOpen,
  themePreference,
  reducedMotion,
  sidebarCollapsed,
  uiLanguage,
  diagnosticReport,
  engineHealth,
  onChangeTheme,
  onChangeLanguage,
  onToggleReducedMotion,
  onToggleSidebar,
  onRefreshDiagnostics,
  onOpenAbout,
  onClose
}) => {
  const [internalLanguage, setInternalLanguage] = useState<UiLanguage>(() => getStoredUiLanguage());
  const activeLanguage = uiLanguage ?? internalLanguage;

  if (!isOpen) return null;

  const handleSelectLanguage = (lang: UiLanguage) => {
    setStoredUiLanguage(lang);
    setInternalLanguage(lang);
    onChangeLanguage?.(lang);
  };

  return (
    <div className="settings-popover" role="dialog" aria-label="Application Settings">
      <div className="settings-group">
        <div className="finding-block-label">Appearance &amp; Theme</div>
        <div className="theme-row">
          <button
            type="button"
            className={`theme-choice ${themePreference === "light" ? "active" : ""}`}
            onClick={() => onChangeTheme("light")}
          >
            <IconSun size={13} /> Reading Room
          </button>
          <button
            type="button"
            className={`theme-choice ${themePreference === "dark" ? "active" : ""}`}
            onClick={() => onChangeTheme("dark")}
          >
            <IconMoon size={13} /> After Hours
          </button>
          <button
            type="button"
            className={`theme-choice ${themePreference === "system" ? "active" : ""}`}
            onClick={() => onChangeTheme("system")}
          >
            System
          </button>
        </div>
      </div>

      <div className="settings-group">
        <div className="finding-block-label">UI Language</div>
        <div className="theme-row" role="group" aria-label="UI Language">
          {UI_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              className={`theme-choice ${activeLanguage === lang.code ? "active" : ""}`}
              onClick={() => handleSelectLanguage(lang.code)}
              aria-pressed={activeLanguage === lang.code}
            >
              {lang.nativeLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="settings-group">
        <div className="finding-block-label">Accessibility &amp; Workspace</div>
        <label
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "0.85rem",
            cursor: "pointer",
            marginBottom: "6px"
          }}
        >
          <span>Reduce motion &amp; transitions</span>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={onToggleReducedMotion}
          />
        </label>
        <label
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "0.85rem",
            cursor: "pointer"
          }}
        >
          <span>Compact left navigation rail</span>
          <input
            type="checkbox"
            checked={sidebarCollapsed}
            onChange={onToggleSidebar}
          />
        </label>
      </div>

      <DiagnosticsPanel
        diagnosticReport={diagnosticReport}
        engineHealth={engineHealth}
        onRefreshDiagnostics={onRefreshDiagnostics}
      />

      <div className="settings-group">
        <div className="finding-block-label">Privacy &amp; Licensing</div>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            padding: "8px 10px",
            backgroundColor: "var(--bg-canvas)",
            border: "1px solid var(--rule-subtle)",
            borderRadius: "var(--radius-sm)",
            fontSize: "0.75rem",
            color: "var(--text-secondary)"
          }}
        >
          <IconShield size={14} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span>{PRIVACY_NOTICE}</span>
            <span style={{ color: "var(--text-muted)" }}>{DISTRIBUTION_LICENSING_NOTICE}</span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          paddingTop: "8px",
          borderTop: "1px solid var(--rule-subtle)"
        }}
      >
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          onClick={() => {
            onClose();
            onOpenAbout();
          }}
        >
          About DocuReady
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
};

export interface AboutModalProps {
  isOpen: boolean;
  appVersion: string;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, appVersion, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="About DocuReady"
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "18px",
            paddingBottom: "12px",
            borderBottom: "1px solid var(--rule-subtle)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <DocuReadyArchivalLogo size={28} />
            <div>
              <h3 style={{ margin: 0 }}>DocuReady Desktop</h3>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Version {appVersion} &middot; The Modern Archive
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={onClose}
            aria-label="Close About"
          >
            Close
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <section>
            <h4 style={{ margin: "0 0 4px 0" }}>What DocuReady Is</h4>
            <p className="body-copy" style={{ margin: 0 }}>
              DocuReady is a local-processing document-readiness preparation aid for students, applicants, and clerical reviewers. It organises applicant packets, extracts text with page and bounding-box provenance, compares details across records, and highlights discrepancies before official portal submission.
            </p>
          </section>

          <section>
            <h4 style={{ margin: "0 0 4px 0" }}>Privacy &amp; Distribution Notice</h4>
            <p className="body-copy" style={{ margin: "0 0 6px 0" }}>
              {PRIVACY_NOTICE}
            </p>
            <p className="support-copy" style={{ margin: 0 }}>
              {DISTRIBUTION_LICENSING_NOTICE}
            </p>
          </section>

          <section>
            <h4 style={{ margin: "0 0 4px 0" }}>Team &amp; Project Attribution</h4>
            <p className="body-copy" style={{ margin: 0 }}>
              Built by <strong>Team Algoryxz</strong> (Smarak Padhi, Deeptiman, Akriti, and Susmita) for <strong>NIRMAN 6.0</strong>.
            </p>
          </section>

          <section>
            <h4 style={{ margin: "0 0 4px 0" }}>Important Limitations</h4>
            <p className="body-copy" style={{ margin: 0 }}>
              DocuReady is an advisory preparation tool. It is not a government portal, legal authority, or identity verification service, and a passing readiness score does not guarantee statutory approval.
            </p>
          </section>

          <section>
            <h4 style={{ margin: "0 0 4px 0" }}>Acknowledgements &amp; Licences</h4>
            <p className="mono-cell" style={{ margin: 0 }}>
              Apache-2.0 License &middot; Electron &middot; React &middot; PDF.js &middot; PyMuPDF (AGPLv3, C-LIC-01 open) &middot; Tesseract OCR 5.4.0
            </p>
          </section>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "20px" }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
