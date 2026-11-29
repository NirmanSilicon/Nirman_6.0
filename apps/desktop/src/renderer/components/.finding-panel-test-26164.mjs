import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React, { useState } from "react";
import { filterFindings } from "../../shared/evidence.ts";
import { IconCheckCircle, IconAlertTriangle, IconXCircle, IconSearch, IconEye, IconReplace, IconScale, IconInfo, IconDocument, IconLock } from "./Icons.tsx";
function getStatusPresentation(status) {
    switch (status.toUpperCase()) {
        case "PASS":
            return {
                label: "PASS",
                icon: _jsx(IconCheckCircle, { size: 13, className: "status-svg-pass" }),
                className: "pass"
            };
        case "WARN":
            return {
                label: "WARN",
                icon: _jsx(IconAlertTriangle, { size: 13, className: "status-svg-warn" }),
                className: "warn"
            };
        case "UNCERTAIN":
            return {
                label: "UNCERTAIN",
                icon: _jsx(IconAlertTriangle, { size: 13, className: "status-svg-warn" }),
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
                icon: _jsx(IconInfo, { size: 13, className: "status-svg-review" }),
                className: "review"
            };
        case "NOT_APPLICABLE":
            return {
                label: "NOT_APPLICABLE",
                icon: _jsx(IconInfo, { size: 13 }),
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
                icon: _jsx(IconXCircle, { size: 13, className: "status-svg-fail" }),
                className: "fail"
            };
        case "FAIL":
        default:
            return {
                label: "FAIL",
                icon: _jsx(IconXCircle, { size: 13, className: "status-svg-fail" }),
                className: "fail"
            };
    }
}
function getReviewGuidance(reasonCode) {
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
export const FindingPanel = ({ findings, evidenceItems, selectedRuleId, onSelectFinding, onInspectEvidence, onReplaceDocumentByName, onSelectDocumentByName, previousScore, currentScore, ocrCorrections, onSaveOcrCorrection }) => {
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("severity");
    const [localCorrections, setLocalCorrections] = useState({});
    const [editingEvidenceId, setEditingEvidenceId] = useState(null);
    const [draftValue, setDraftValue] = useState("");
    const [draftReason, setDraftReason] = useState("");
    const [draftError, setDraftError] = useState("");
    const mergedCorrections = { ...localCorrections, ...(ocrCorrections || {}) };
    const startCorrectionEdit = (ev) => {
        const existing = mergedCorrections[ev.id];
        setEditingEvidenceId(ev.id);
        setDraftValue(existing ? existing.correctedValue : ev.rawSnippet || "");
        setDraftReason(existing ? existing.reason : "");
        setDraftError("");
    };
    const handleSaveCorrection = (ev, finding) => {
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
        const entry = {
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
    return (_jsxs("section", { className: "finding-panel", role: "region", "aria-label": "Audit findings and explainability", children: [_jsxs("div", { className: "panel-header", children: [_jsxs("div", { className: "panel-header-title-group", children: [_jsx(IconScale, { size: 16, className: "panel-header-icon" }), _jsx("h3", { className: "panel-title", children: "Findings & Explainability" })] }), _jsxs("span", { className: "badge count-badge", children: [findings.length, " Total"] })] }), previousScore !== undefined && previousScore !== null && currentScore !== undefined && currentScore !== null && (_jsxs("div", { className: "score-delta-banner", role: "status", children: [_jsx(IconCheckCircle, { size: 14, className: "text-teal" }), _jsxs("span", { children: [_jsx("strong", { children: "Re-Audit Comparison:" }), " Readiness score ", previousScore !== currentScore ? (_jsxs(_Fragment, { children: ["changed from ", _jsxs("strong", { children: [previousScore, "/100"] }), " to ", _jsxs("strong", { children: [currentScore, "/100"] }), " ", _jsxs("span", { className: currentScore > previousScore ? "text-teal font-semibold" : "text-amber font-semibold", children: ["(", currentScore > previousScore ? "▲ +" : "▼ ", currentScore - previousScore, " pts)"] })] })) : (_jsxs(_Fragment, { children: ["confirmed stable at ", _jsxs("strong", { children: [currentScore, "/100"] }), " across replacement"] }))] })] })), _jsxs("div", { className: "finding-controls", children: [_jsxs("div", { className: "scrollable-filter-strip", role: "tablist", "aria-label": "Filter findings by status", children: [_jsxs("button", { type: "button", role: "tab", "aria-selected": statusFilter === "ALL", className: `filter-rect ${statusFilter === "ALL" ? "active" : ""}`, onClick: () => setStatusFilter("ALL"), children: ["All (", counts.all, ")"] }), _jsxs("button", { type: "button", role: "tab", "aria-selected": statusFilter === "FAIL", className: `filter-rect fail ${statusFilter === "FAIL" ? "active" : ""}`, onClick: () => setStatusFilter("FAIL"), children: [_jsx(IconXCircle, { size: 12 }), "Fail (", counts.fail, ")"] }), _jsxs("button", { type: "button", role: "tab", "aria-selected": statusFilter === "WARN", className: `filter-rect warn ${statusFilter === "WARN" ? "active" : ""}`, onClick: () => setStatusFilter("WARN"), children: [_jsx(IconAlertTriangle, { size: 12 }), "Warn (", counts.warn, ")"] }), _jsxs("button", { type: "button", role: "tab", "aria-selected": statusFilter === "REVIEW" || statusFilter === "MANUAL_REVIEW", className: `filter-rect review ${statusFilter === "REVIEW" || statusFilter === "MANUAL_REVIEW" ? "active" : ""}`, onClick: () => setStatusFilter("REVIEW"), children: [_jsx(IconInfo, { size: 12 }), "Review (", counts.review, ")"] }), _jsxs("button", { type: "button", role: "tab", "aria-selected": statusFilter === "UNCERTAIN", className: `filter-rect warn ${statusFilter === "UNCERTAIN" ? "active" : ""}`, onClick: () => setStatusFilter("UNCERTAIN"), children: [_jsx(IconAlertTriangle, { size: 12 }), "Uncertain (", counts.uncertain, ")"] }), _jsxs("button", { type: "button", role: "tab", "aria-selected": statusFilter === "PASS", className: `filter-rect pass ${statusFilter === "PASS" ? "active" : ""}`, onClick: () => setStatusFilter("PASS"), children: [_jsx(IconCheckCircle, { size: 12 }), "Pass (", counts.pass, ")"] }), _jsxs("button", { type: "button", role: "tab", "aria-selected": statusFilter === "NOT_APPLICABLE", className: `filter-rect ${statusFilter === "NOT_APPLICABLE" ? "active" : ""}`, onClick: () => setStatusFilter("NOT_APPLICABLE"), children: ["N/A (", counts.notApplicable, ")"] }), (statusFilter !== "ALL" || searchQuery) && (_jsx("button", { type: "button", className: "filter-rect", onClick: () => {
                                    setStatusFilter("ALL");
                                    setSearchQuery("");
                                }, children: "Reset" }))] }), _jsxs("div", { className: "finding-search-row", children: [_jsxs("div", { className: "search-input-wrapper", children: [_jsx(IconSearch, { size: 14, className: "search-icon" }), _jsx("input", { type: "text", className: "search-input", placeholder: "Search findings, fields, or documents...", value: searchQuery, onChange: (e) => setSearchQuery(e.target.value), "aria-label": "Search findings" })] }), _jsxs("select", { className: "sort-dropdown", value: sortBy, onChange: (e) => setSortBy(e.target.value), "aria-label": "Sort findings", children: [_jsx("option", { value: "severity", children: "Sort by Severity" }), _jsx("option", { value: "rule_id", children: "Sort by Rule ID" }), _jsx("option", { value: "status", children: "Sort by Status" })] })] })] }), _jsx("div", { className: "finding-list", role: "feed", children: filteredFindings.length === 0 ? (_jsx("div", { className: "empty-state", children: _jsx("p", { children: findings.length === 0
                            ? "Run pre-flight audit to generate deterministic compliance findings."
                            : "No findings match the current filter and search query." }) })) : (filteredFindings.map((finding) => {
                    const isSelected = finding.rule_id === selectedRuleId;
                    const presentation = getStatusPresentation(finding.status);
                    const isReviewState = finding.status === "REVIEW" || finding.status === "MANUAL_REVIEW";
                    const isUncertainState = finding.status.toUpperCase() === "UNCERTAIN";
                    const guidance = isReviewState || isUncertainState
                        ? getReviewGuidance(finding.reason_code)
                        : null;
                    // Find matching evidence items for this rule
                    const ruleEvidence = evidenceItems.filter((item) => item.ruleId === finding.rule_id);
                    return (_jsxs("article", { id: `finding-${finding.rule_id}`, className: `finding-card ${presentation.className} ${isSelected ? "selected" : ""}`, onClick: () => onSelectFinding(finding.rule_id), tabIndex: 0, role: "article", "aria-label": `Rule ${finding.rule_id}: ${finding.rule_name}, Status: ${presentation.label}`, children: [_jsxs("div", { className: "finding-header", children: [_jsxs("div", { className: "finding-title-group", children: [_jsx("span", { className: "finding-rule-id", children: finding.rule_id }), _jsx("h4", { className: "finding-rule-name", children: finding.rule_name })] }), _jsxs("div", { className: "finding-badges", children: [_jsxs("span", { className: `status-badge ${presentation.className}`, style: presentation.badgeStyle, children: [presentation.icon, presentation.label] }), finding.penalty > 0 && (_jsxs("span", { className: "penalty-badge", title: "Score deduction", children: ["-", finding.penalty, " pts"] }))] })] }), finding.message && (_jsx("p", { className: "finding-message", children: finding.message })), guidance && (_jsxs("div", { className: "review-guidance-box", children: [_jsxs("div", { className: "guidance-header", children: [_jsx(IconInfo, { size: 14, className: "text-amber" }), _jsx("strong", { children: isUncertainState
                                                    ? "Uncertain Evidence (Not an Automatic Failure):"
                                                    : "Conservative Pre-Flight Abstention:" })] }), _jsx("p", { className: "guidance-text", children: guidance }), finding.reason_code && (_jsxs("span", { className: "reason-code-tag", children: ["Rule ", finding.rule_id, " \u00B7 Reason: ", finding.reason_code] }))] })), finding.remediation && (_jsxs("div", { className: "remediation-box", children: [_jsx("strong", { className: "remediation-label", children: "Recommended Remediation:" }), _jsx("p", { className: "remediation-text", children: finding.remediation })] })), finding.documents_involved && finding.documents_involved.length > 0 && (_jsxs("div", { className: "documents-involved-row", children: [_jsx("span", { className: "meta-label", children: "Documents:" }), _jsx("div", { className: "doc-tags", children: finding.documents_involved.map((docName, idx) => (_jsxs("button", { type: "button", className: "doc-tag-btn", title: `Click to view '${docName}' in evidence viewer`, onClick: (e) => {
                                                e.stopPropagation();
                                                if (onSelectDocumentByName) {
                                                    onSelectDocumentByName(docName);
                                                }
                                            }, children: [_jsx(IconDocument, { size: 11 }), docName] }, idx))) })] })), finding.statutory_reference && (_jsxs("div", { className: "statutory-ref-row", children: [_jsx("span", { className: "meta-label", children: "Statutory Basis:" }), _jsx("span", { className: "statutory-ref-text", children: finding.statutory_reference })] })), ruleEvidence.length > 0 && (_jsxs("div", { className: "evidence-section", children: [_jsxs("span", { className: "evidence-section-title", children: ["Verified Evidence Anchors (", ruleEvidence.length, "):"] }), _jsx("div", { className: "evidence-items-list", children: ruleEvidence.map((ev) => {
                                            const correction = mergedCorrections[ev.id];
                                            const isEditing = editingEvidenceId === ev.id;
                                            const regionLabel = ev.boundingBox
                                                ? `[${ev.boundingBox.map((n) => Math.round(n)).join(", ")}]`
                                                : "Unavailable";
                                            return (_jsxs("div", { className: `evidence-item ${ev.hasProvenance && ev.pageNumber !== null ? "clickable" : "unlocated"}`, onClick: (e) => {
                                                    e.stopPropagation();
                                                    if (ev.hasProvenance && ev.pageNumber !== null && ev.pageNumber > 0) {
                                                        onInspectEvidence(ev);
                                                    }
                                                }, children: [_jsxs("div", { className: "evidence-meta", children: [_jsxs("span", { className: "evidence-doc", children: [ev.fileName || ev.documentType, " ", ev.pageNumber !== null && ev.pageNumber > 0
                                                                        ? `(p. ${ev.pageNumber})`
                                                                        : "(Page unavailable)"] }), _jsxs("span", { className: "evidence-method", children: [ev.extractionMethod === "TESSERACT_OCR" ? "OCR Engine" : ev.extractionMethod === "NONE" ? "Unlocated" : "Vector Extraction", ev.ocrConfidence !== null
                                                                        ? ` · ${(ev.ocrConfidence * 100).toFixed(0)}% OCR conf`
                                                                        : " · OCR conf N/A"] })] }), _jsxs("div", { style: {
                                                            display: "flex",
                                                            flexWrap: "wrap",
                                                            gap: "8px",
                                                            fontSize: "0.75rem",
                                                            color: "var(--text-muted)",
                                                            marginBottom: "6px"
                                                        }, children: [_jsxs("span", { children: ["Field: ", _jsx("strong", { children: ev.extractedField || finding.field })] }), _jsxs("span", { children: ["Page: ", _jsx("strong", { children: ev.pageNumber ?? "Unavailable" })] }), _jsxs("span", { children: ["Region: ", _jsx("strong", { children: regionLabel })] }), _jsxs("span", { children: ["Rule: ", _jsx("strong", { children: finding.rule_id }), finding.reason_code ? ` (${finding.reason_code})` : ""] })] }), _jsxs("div", { className: "evidence-snippet", children: [_jsx("div", { style: { fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "2px" }, children: "Original OCR value:" }), ev.rawSnippet.includes("[REDACTED") ? (_jsxs("div", { className: "redacted-privacy-pill", title: "Private applicant details are protected by zero-PII local redaction", children: [_jsx(IconLock, { size: 12, className: "text-teal" }), _jsx("span", { children: "Confidential identity token (masked for privacy)" })] })) : ev.rawSnippet ? (_jsx("code", { children: ev.rawSnippet })) : (_jsx("span", { className: "text-muted", children: "No text snippet available for this finding." }))] }), correction && (_jsxs("div", { style: {
                                                            marginTop: "6px",
                                                            padding: "6px 8px",
                                                            backgroundColor: "var(--tone-pass-bg)",
                                                            border: "1px solid var(--tone-pass-border)",
                                                            borderRadius: "var(--radius-sm)",
                                                            fontSize: "0.78rem"
                                                        }, onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }, children: [_jsxs("strong", { style: { color: "var(--tone-pass-text)" }, children: ["Manually Corrected (", correction.source, ")"] }), _jsx("span", { style: { fontSize: "0.7rem", color: "var(--text-muted)" }, children: correction.correctedAt })] }), _jsxs("div", { style: { marginTop: "3px" }, children: ["Corrected value: ", _jsx("code", { children: correction.correctedValue })] }), _jsxs("div", { style: { marginTop: "2px", color: "var(--text-secondary)" }, children: ["Reason: ", correction.reason] })] })), isEditing && (_jsxs("div", { style: {
                                                            marginTop: "8px",
                                                            padding: "8px",
                                                            backgroundColor: "var(--bg-surface-elevated)",
                                                            border: "1px solid var(--rule-strong)",
                                                            borderRadius: "var(--radius-sm)",
                                                            display: "flex",
                                                            flexDirection: "column",
                                                            gap: "6px"
                                                        }, onClick: (e) => e.stopPropagation(), children: [_jsx("label", { style: { fontSize: "0.74rem", fontWeight: 600 }, children: "Human-assisted OCR correction (original OCR value preserved)" }), _jsx("input", { type: "text", className: "search-input", style: { padding: "5px 8px", fontSize: "0.8rem" }, value: draftValue, onChange: (e) => setDraftValue(e.target.value), placeholder: "Enter corrected value", "aria-label": "Corrected OCR value" }), _jsx("input", { type: "text", className: "search-input", style: { padding: "5px 8px", fontSize: "0.8rem" }, value: draftReason, onChange: (e) => setDraftReason(e.target.value), placeholder: "Reason for correction (e.g. faint ink, smudge)", "aria-label": "Correction reason" }), draftError && (_jsx("span", { style: { fontSize: "0.72rem", color: "var(--tone-fail-text)" }, children: draftError })), _jsxs("div", { style: { display: "flex", gap: "6px" }, children: [_jsx("button", { type: "button", className: "btn-inspect-evidence", onClick: () => handleSaveCorrection(ev, finding), children: "Save Correction" }), _jsx("button", { type: "button", className: "filter-rect", style: { padding: "4px 8px", fontSize: "0.75rem" }, onClick: () => {
                                                                            setEditingEvidenceId(null);
                                                                            setDraftError("");
                                                                        }, children: "Cancel" })] })] })), _jsxs("div", { className: "evidence-action-row", style: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }, children: [ev.hasProvenance && ev.pageNumber !== null && ev.pageNumber > 0 ? (_jsxs("button", { type: "button", className: "btn-inspect-evidence", onClick: (e) => {
                                                                    e.stopPropagation();
                                                                    onInspectEvidence(ev);
                                                                }, children: [_jsx(IconEye, { size: 12 }), "Highlight in Document"] })) : (_jsx("span", { className: "text-muted", style: { fontSize: "0.72rem" }, children: "Page location unavailable" })), !isEditing && (_jsx("button", { type: "button", className: "filter-rect", style: { padding: "3px 8px", fontSize: "0.72rem" }, onClick: (e) => {
                                                                    e.stopPropagation();
                                                                    startCorrectionEdit(ev);
                                                                }, children: correction ? "Edit OCR Correction" : "Correct OCR Value" }))] })] }, ev.id));
                                        }) })] })), onReplaceDocumentByName && finding.documents_involved && finding.documents_involved.length > 0 && (_jsx("div", { className: "finding-card-actions", children: _jsxs("button", { type: "button", className: "btn-replace-doc-quick", onClick: (e) => {
                                        e.stopPropagation();
                                        onReplaceDocumentByName(finding.documents_involved[0]);
                                    }, title: `Replace document '${finding.documents_involved[0]}' to resolve this finding`, children: [_jsx(IconReplace, { size: 12 }), "Replace ", finding.documents_involved[0]] }) }))] }, finding.rule_id));
                })) })] }));
};
