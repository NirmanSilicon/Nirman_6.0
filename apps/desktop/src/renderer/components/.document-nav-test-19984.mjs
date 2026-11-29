import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from "react";
import { IconDocument, IconCheckCircle, IconAlertTriangle, IconXCircle, IconReplace, IconTrash } from "./Icons.tsx";
function formatBytes(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    if (bytes < 1024 * 1024)
        return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
export const DocumentNav = ({ documents, activeDocumentId, onSelectDocument, onReplaceDocument, onRemoveDocument, findingCountsByDocument = {}, replacedDocIds = new Set(), isAuditing = false }) => {
    return (_jsxs("aside", { className: "document-nav-panel", "aria-label": "Audit documents navigation", children: [_jsxs("div", { className: "panel-header", children: [_jsxs("div", { className: "panel-header-title-group", children: [_jsx(IconDocument, { size: 16, className: "panel-header-icon" }), _jsx("h3", { className: "panel-title", children: "Packet Documents" })] }), _jsx("span", { className: "badge count-badge", children: documents.length })] }), _jsx("div", { className: "document-list", children: documents.length === 0 ? (_jsx("div", { className: "empty-state", children: _jsx("p", { children: "No documents staged in current session." }) })) : (documents.map((doc) => {
                    const isActive = doc.id === activeDocumentId;
                    const isReplaced = replacedDocIds.has(doc.id);
                    const counts = findingCountsByDocument[doc.name] || {
                        pass: 0,
                        fail: 0,
                        warn: 0
                    };
                    return (_jsxs("div", { className: `document-card-container ${isActive ? "active" : ""}`, children: [_jsxs("button", { type: "button", className: `document-card ${isActive ? "active" : ""}`, onClick: () => onSelectDocument(doc), disabled: isAuditing, "aria-current": isActive ? "true" : undefined, "aria-label": `${doc.name}, ${doc.fileType.toUpperCase()}, ${counts.fail} issues, ${counts.warn} warnings, ${counts.pass} passes`, children: [_jsxs("div", { className: "document-card-header", children: [_jsx("span", { className: "doc-icon", children: _jsx(IconDocument, { size: 16 }) }), _jsx("span", { className: "doc-name", title: doc.name, children: doc.name })] }), _jsxs("div", { className: "document-card-meta", children: [_jsx("span", { className: "doc-type-badge", children: doc.fileType.toUpperCase() }), _jsx("span", { className: "doc-size", children: formatBytes(doc.size) }), isReplaced && (_jsx("span", { className: "doc-replaced-badge", title: "Document was replaced. Ready to re-audit.", children: "Replaced" }))] }), (counts.fail > 0 || counts.warn > 0 || counts.pass > 0) && (_jsxs("div", { className: "document-finding-indicators", children: [counts.fail > 0 && (_jsxs("span", { className: "badge badge-fail", title: `${counts.fail} issue(s)`, children: [_jsx(IconXCircle, { size: 12 }), counts.fail, " FAIL"] })), counts.warn > 0 && (_jsxs("span", { className: "badge badge-warn", title: `${counts.warn} warning(s)`, children: [_jsx(IconAlertTriangle, { size: 12 }), counts.warn, " WARN"] })), counts.pass > 0 && (_jsxs("span", { className: "badge badge-pass", title: `${counts.pass} passed`, children: [_jsx(IconCheckCircle, { size: 12 }), counts.pass, " PASS"] }))] }))] }), _jsxs("div", { className: "doc-card-actions", children: [onReplaceDocument && (_jsxs("button", { type: "button", className: "btn-card-action", onClick: () => onReplaceDocument(doc), title: `Replace '${doc.name}' with another file`, disabled: isAuditing, children: [_jsx(IconReplace, { size: 12 }), "Replace"] })), onRemoveDocument && (_jsx("button", { type: "button", className: "btn-card-action btn-card-action-danger", onClick: () => onRemoveDocument(doc), title: `Remove '${doc.name}' from session`, disabled: isAuditing, children: _jsx(IconTrash, { size: 12 }) }))] })] }, doc.id));
                })) })] }));
};
