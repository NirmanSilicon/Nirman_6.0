"""
Privacy-Conscious Audit Report Exporter for DocuReady
Exports audit results and evidence citations to structured JSON and formatted Markdown summaries.
Supports:
- Legacy readiness summary (Markdown & JSON)
- Applicant-friendly reports (Markdown & JSON)
- Detailed technical validation reports (Markdown & JSON)
- Single-document, grouped-document, welfare scheme preparation, and missing-document checklists
Ensures citizen privacy by masking raw evidence snippets, PII values, raw OCR text, and local/temp paths by default.
"""

from __future__ import annotations

import json
import os
from enum import Enum
from typing import Any, Dict, List, Optional, Union

from pydantic import BaseModel, Field

from docuready.domain.enums import Status
from docuready.domain.models import (
    AuditResult,
    DEMO_SNAPSHOT_DISCLAIMER_BODY,
    DEMO_SNAPSHOT_DISCLAIMER_TITLE,
    DOC_TYPE_LABELS,
    DocumentType,
)
from docuready.report.redact import redact_audit_result_dict, redact_text_pii

_sanitize_message = redact_text_pii


class CheckMode(str, Enum):
    """Supported validation / preparation check modes for reporting."""

    SINGLE_DOCUMENT = "single_document"
    GROUPED_DOCUMENT = "grouped_document"
    WELFARE_SCHEME = "welfare_scheme"
    MISSING_DOCUMENT_CHECKLIST = "missing_document_checklist"


CHECK_MODE_LABELS: Dict[CheckMode, str] = {
    CheckMode.SINGLE_DOCUMENT: "Single-Document Check",
    CheckMode.GROUPED_DOCUMENT: "Grouped-Document Consistency Check",
    CheckMode.WELFARE_SCHEME: "Welfare Scheme Preparation",
    CheckMode.MISSING_DOCUMENT_CHECKLIST: "Missing-Document Checklist",
}

_PLAIN_STATUS_LABELS: Dict[str, str] = {
    Status.PASS.value: "Verified",
    Status.WARN.value: "Warning — Please Check",
    Status.REVIEW.value: "Needs Manual Review",
    Status.FAIL.value: "Action Required",
    Status.MISSING.value: "Missing Document",
    Status.NOT_APPLICABLE.value: "Not Applicable",
}


class ReportContext(BaseModel):
    """Optional workflow and scheme-rule metadata enriching exported reports."""

    check_mode: CheckMode = CheckMode.WELFARE_SCHEME
    documents_received: List[str] = Field(default_factory=list)
    documents_missing: List[str] = Field(default_factory=list)
    uncertain_fields: List[Dict[str, Any]] = Field(default_factory=list)
    manual_corrections: List[Dict[str, Any]] = Field(default_factory=list)
    scheme_rule_reference: Optional[str] = None
    scheme_rule_version: Optional[str] = None
    scheme_approval_state: Optional[str] = None
    review_status: Optional[str] = None
    extracted_documents: Optional[Dict[str, Any]] = None


def _normalize_check_mode(value: Any) -> CheckMode:
    if isinstance(value, CheckMode):
        return value
    if value is None:
        return CheckMode.WELFARE_SCHEME
    normalized = str(value).strip().lower().replace("-", "_").replace(" ", "_")
    aliases = {
        "single": CheckMode.SINGLE_DOCUMENT,
        "single_doc": CheckMode.SINGLE_DOCUMENT,
        "grouped": CheckMode.GROUPED_DOCUMENT,
        "grouped_doc": CheckMode.GROUPED_DOCUMENT,
        "scheme": CheckMode.WELFARE_SCHEME,
        "welfare": CheckMode.WELFARE_SCHEME,
        "checklist": CheckMode.MISSING_DOCUMENT_CHECKLIST,
        "missing_checklist": CheckMode.MISSING_DOCUMENT_CHECKLIST,
    }
    if normalized in aliases:
        return aliases[normalized]
    try:
        return CheckMode(normalized)
    except ValueError:
        return CheckMode.WELFARE_SCHEME


def _coerce_context(
    context: Optional[Union[ReportContext, Dict[str, Any]]],
) -> ReportContext:
    if context is None:
        return ReportContext()
    if isinstance(context, ReportContext):
        return context
    data = dict(context)
    if "check_mode" in data:
        data["check_mode"] = _normalize_check_mode(data["check_mode"])
    return ReportContext(**data)


def _format_doc_label(doc_name: str) -> str:
    try:
        return DOC_TYPE_LABELS[DocumentType(doc_name)]
    except (ValueError, KeyError):
        return str(doc_name)


def _dedupe_preserve_order(items: List[str]) -> List[str]:
    seen = set()
    out: List[str] = []
    for item in items:
        key = str(item).strip()
        if key and key not in seen:
            seen.add(key)
            out.append(key)
    return out


def _collect_documents_received_and_missing(
    result: AuditResult,
    ctx: ReportContext,
) -> tuple[List[str], List[str]]:
    received: List[str] = list(ctx.documents_received)
    missing: List[str] = list(ctx.documents_missing)

    if ctx.extracted_documents:
        for doc_key, doc_obj in ctx.extracted_documents.items():
            doc_status = getattr(doc_obj, "status", None)
            if doc_status is None and isinstance(doc_obj, dict):
                doc_status = doc_obj.get("status")
            doc_type = getattr(doc_obj, "doc_type", None)
            if doc_type is None and isinstance(doc_obj, dict):
                doc_type = doc_obj.get("doc_type", doc_key)
            doc_name = doc_type.value if isinstance(doc_type, Enum) else str(doc_type or doc_key)
            if str(doc_status).upper() == "MISSING":
                missing.append(doc_name)
            else:
                received.append(doc_name)

    for finding in result.findings:
        if finding.resolved_status == Status.MISSING:
            missing.extend(finding.documents_involved)
        else:
            for doc in finding.documents_involved:
                if doc not in missing:
                    received.append(doc)

    missing_deduped = _dedupe_preserve_order(missing)
    missing_set = set(missing_deduped)
    received_deduped = [d for d in _dedupe_preserve_order(received) if d not in missing_set]
    return received_deduped, missing_deduped


def _collect_uncertain_fields(
    result: AuditResult,
    ctx: ReportContext,
) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = [dict(u) for u in ctx.uncertain_fields]
    seen_keys = {
        (str(u.get("document_type", "")), str(u.get("field_name", "")), str(u.get("rule_id", "")))
        for u in items
    }

    if ctx.extracted_documents:
        for doc_key, doc_obj in ctx.extracted_documents.items():
            doc_type = getattr(doc_obj, "doc_type", None)
            if doc_type is None and isinstance(doc_obj, dict):
                doc_type = doc_obj.get("doc_type", doc_key)
            doc_name = doc_type.value if isinstance(doc_type, Enum) else str(doc_type or doc_key)
            fields = getattr(doc_obj, "fields", None)
            if fields is None and isinstance(doc_obj, dict):
                fields = doc_obj.get("fields", {})
            if isinstance(fields, dict):
                for fname, fobj in fields.items():
                    is_unc = getattr(fobj, "is_uncertain", None)
                    reason = getattr(fobj, "uncertainty_reason", None)
                    conf = getattr(fobj, "calibrated_confidence", None)
                    if isinstance(fobj, dict):
                        is_unc = fobj.get("is_uncertain", False)
                        reason = fobj.get("uncertainty_reason")
                        conf = fobj.get("calibrated_confidence", fobj.get("confidence"))
                    if is_unc:
                        key = (doc_name, str(fname), "")
                        if key not in seen_keys:
                            seen_keys.add(key)
                            items.append(
                                {
                                    "document_type": doc_name,
                                    "field_name": str(fname),
                                    "reason": reason or "Extraction marked uncertain",
                                    "confidence": conf,
                                }
                            )

    for finding in result.findings:
        if finding.resolved_status == Status.REVIEW or "UNCERTAIN" in finding.reason_code or "UNCERTAIN" in finding.rule_id:
            doc_str = ", ".join(finding.documents_involved) if finding.documents_involved else "PACKET"
            key = (doc_str, finding.field, finding.rule_id)
            if key not in seen_keys:
                seen_keys.add(key)
                items.append(
                    {
                        "document_type": doc_str,
                        "field_name": finding.field,
                        "reason": finding.message,
                        "rule_id": finding.rule_id,
                    }
                )

    return items


def _collect_scheme_rule_metadata(
    result: AuditResult,
    ctx: ReportContext,
) -> Dict[str, Any]:
    derived_refs = _dedupe_preserve_order(
        [f.statutory_reference for f in result.findings if f.statutory_reference]
    )
    return {
        "scheme_name": result.scheme_name,
        "reference": ctx.scheme_rule_reference or (", ".join(derived_refs) if derived_refs else "N/A"),
        "version": ctx.scheme_rule_version or "unspecified",
        "approval_state": ctx.scheme_approval_state or "UNSPECIFIED",
        "as_of": result.as_of,
    }


def _resolve_review_status(result: AuditResult, ctx: ReportContext) -> str:
    if ctx.review_status:
        return ctx.review_status
    mapping = {
        "NO_ISSUES_FOUND": "NO_ISSUES_FOUND",
        "NEEDS_CHECKS": "HUMAN_REVIEW_REQUIRED",
        "NOT_READY": "ACTION_REQUIRED",
    }
    return mapping.get(result.readiness.value, result.readiness.value)


def _build_checklist_items(
    received: List[str],
    missing: List[str],
) -> List[Dict[str, Any]]:
    checklist: List[Dict[str, Any]] = []
    for doc in received:
        checklist.append(
            {
                "document": doc,
                "label": _format_doc_label(doc),
                "received": True,
                "status": "RECEIVED",
            }
        )
    for doc in missing:
        checklist.append(
            {
                "document": doc,
                "label": _format_doc_label(doc),
                "received": False,
                "status": "MISSING",
            }
        )
    return checklist


# ---------------------------------------------------------------------------
# Legacy / Baseline Exporters (Preserved for Backward Compatibility)
# ---------------------------------------------------------------------------


def export_audit_report_json(
    result: AuditResult,
    output_path: str,
    redact: bool = True,
    canonical: bool = False,
) -> str:
    """
    Exports AuditResult object into formatted JSON report.
    By default (redact=True), masks raw document snippets and extracted citizen PII.
    When canonical=True, excludes volatile execution metrics for deterministic replay.
    """
    data = result.to_public_dict(canonical=canonical)
    if redact:
        data = redact_audit_result_dict(data)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    return output_path


def generate_readiness_summary_markdown(
    result: AuditResult,
    redact: bool = True,
    canonical: bool = False,
) -> str:
    """
    Generates a professional markdown Pre-Submission Readiness Certificate / Audit Report.
    By default (redact=True), masks raw document snippets and citizen PII.
    When canonical=True, excludes volatile execution metrics for deterministic replay.
    """
    status_emojis = {
        "NO_ISSUES_FOUND": "🟢 NO ISSUES FOUND",
        "NEEDS_CHECKS": "🟡 CHECKS NEEDED",
        "NOT_READY": "🔴 NOT READY",
    }
    status_label = status_emojis[result.readiness.value]

    md = []
    md.append("# DOCUREADY PRE-SUBMISSION READINESS REPORT")
    if result.pack_status == "demo_snapshot":
        md.append(f"**{DEMO_SNAPSHOT_DISCLAIMER_TITLE}**\n")
        md.append(f"{DEMO_SNAPSHOT_DISCLAIMER_BODY}\n")
    if redact:
        md.append("> *Privacy Notice: This report has been redacted to mask extracted personal snippets and citizen identifiers.*  \n")
    md.append(f"**Packet ID:** `{result.packet_id}`  ")
    md.append(f"**Target Scheme:** {result.scheme_name}  ")
    if result.as_of:
        md.append(f"**Effective As Of:** `{result.as_of}`  ")
    if not canonical:
        md.append(f"**Audit Generation Timestamp:** {result.timestamp}  ")
        md.append(f"**Execution Latency:** {result.execution_time_ms:.1f} ms  ")
    md.append(f"**Overall Readiness Score:** **{result.readiness_score} / 100**  ")
    md.append(f"**Determination:** **{status_label}**  \n")
    md.append("---")
    md.append("## Executive Summary")
    counts = result.v2_summary_counts
    md.append(f"- **Confirmed Matches:** {counts[Status.PASS.value]}")
    md.append(f"- **Probable Defects:** {counts[Status.WARN.value]}")
    md.append(f"- **Human Review:** {counts[Status.REVIEW.value]}")
    md.append(f"- **Confirmed Defects:** {counts[Status.FAIL.value]}")
    md.append(f"- **Missing Documents:** {counts[Status.MISSING.value]}")
    md.append(f"- **Not Applicable:** {counts[Status.NOT_APPLICABLE.value]}\n")

    md.append("---")
    md.append("## Detailed Evidence-Linked Findings\n")

    for idx, f in enumerate(result.findings, 1):
        status_badge = f"[{f.resolved_status.value}]"
        penalty_str = f"(-{f.penalty} pts)" if f.penalty > 0 else "(0 pts)"
        msg = _sanitize_message(f.message) if redact else f.message

        md.append(f"### {idx}. {status_badge} {f.rule_name} {penalty_str}")
        md.append(f"- **Rule ID:** `{f.rule_id}`")
        md.append(f"- **Reason Code:** `{f.reason_code}`")
        md.append(f"- **Severity Tier:** `{f.severity.value}`")
        md.append(f"- **Documents Involved:** {', '.join(f.documents_involved)}")
        md.append(f"- **Description:** {msg}")
        md.append(f"- **Statutory Source:** *{f.statutory_reference}*")

        if f.evidence:
            md.append("- **Source Provenance & Evidence:**")
            for ev in f.evidence:
                loc = f"Page {ev.page_number}"
                if ev.bounding_box:
                    loc += f" (Bounding Box: {ev.bounding_box})"
                snippet_txt = "[REDACTED EVIDENCE SNIPPET]" if redact else f'"{ev.raw_snippet}"'
                field_info = f" [Field: `{ev.extracted_field}`]" if ev.extracted_field else ""
                md.append(f"  - `{ev.document_type}`: {snippet_txt} [{loc}]{field_info}")

        remediation = _sanitize_message(f.remediation) if redact else f.remediation
        md.append(f"- **Actionable Remediation Guidance:**  \n  👉 **{remediation}**\n")

    md.append("---")
    md.append("### Legal Notice & System Boundaries")
    md.append(
        "> **Note:** DocuReady is an offline pre-submission demographic consistency and document readiness linter. "
        "It is NOT an official government portal, legal authority, or Aadhaar authentication service. "
        "A successful pre-check does not guarantee scheme eligibility, acceptance, or benefit disbursement. "
        "Final eligibility and benefit disbursement remain strictly under the jurisdiction of official scheme authorities."
    )

    return "\n".join(md)


# ---------------------------------------------------------------------------
# Applicant-Friendly Reports & Missing-Document Checklists
# ---------------------------------------------------------------------------


def build_applicant_report_dict(
    result: AuditResult,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
) -> Dict[str, Any]:
    """
    Builds a clean, applicant-friendly report dictionary containing:
    packet ID, check mode, documents received/missing, plain-language findings,
    warnings, uncertain fields, manual corrections, scheme-rule metadata,
    review status, and timestamp.
    """
    ctx = _coerce_context(context)
    received, missing = _collect_documents_received_and_missing(result, ctx)
    uncertain = _collect_uncertain_fields(result, ctx)
    scheme_rule = _collect_scheme_rule_metadata(result, ctx)
    review_status = _resolve_review_status(result, ctx)

    plain_findings: List[Dict[str, Any]] = []
    warnings: List[Dict[str, Any]] = []

    for f in result.findings:
        status_val = f.resolved_status.value
        item = {
            "status": status_val,
            "status_label": _PLAIN_STATUS_LABELS.get(status_val, status_val),
            "title": f.rule_name,
            "summary": f.message,
            "next_step": f.remediation,
            "documents": [_format_doc_label(d) for d in f.documents_involved],
        }
        plain_findings.append(item)
        if f.resolved_status in (Status.WARN, Status.REVIEW):
            warnings.append(item)

    payload: Dict[str, Any] = {
        "report_type": "applicant_friendly",
        "packet_id": result.packet_id,
        "check_mode": ctx.check_mode.value,
        "check_mode_label": CHECK_MODE_LABELS[ctx.check_mode],
        "scheme_name": result.scheme_name,
        "scheme_rule": scheme_rule,
        "review_status": review_status,
        "readiness": result.readiness.value,
        "readiness_score": result.readiness_score,
        "documents_received": received,
        "documents_missing": missing,
        "missing_document_checklist": _build_checklist_items(received, missing),
        "plain_language_findings": plain_findings,
        "warnings": warnings,
        "uncertain_fields": uncertain,
        "manual_corrections": [dict(c) for c in ctx.manual_corrections],
    }
    if not canonical:
        payload["timestamp"] = result.timestamp

    if redact:
        payload = redact_audit_result_dict(payload, include_raw_ocr=False)
    return payload


def generate_applicant_report_markdown(
    result: AuditResult,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
) -> str:
    """Generates a clean, plain-language Markdown report for applicants."""
    data = build_applicant_report_dict(result, context=context, redact=redact, canonical=canonical)
    scheme_rule = data["scheme_rule"]

    lines: List[str] = []
    lines.append("# DocuReady Applicant Readiness Report")
    if redact:
        lines.append("> *Privacy Notice: Personal identifiers, raw OCR text, and local file paths have been redacted.*")
    lines.append("")
    lines.append(f"- **Packet ID:** `{data['packet_id']}`")
    lines.append(f"- **Check Mode:** {data['check_mode_label']} (`{data['check_mode']}`)")
    lines.append(f"- **Scheme:** {data['scheme_name']}")
    lines.append(f"- **Scheme Rule Reference:** {scheme_rule['reference']}")
    lines.append(f"- **Scheme Rule Version:** `{scheme_rule['version']}`")
    lines.append(f"- **Scheme Rule Approval State:** `{scheme_rule['approval_state']}`")
    lines.append(f"- **Review Status:** `{data['review_status']}`")
    lines.append(f"- **Readiness:** `{data['readiness']}` ({data['readiness_score']} / 100)")
    if not canonical and "timestamp" in data:
        lines.append(f"- **Timestamp:** {data['timestamp']}")
    lines.append("")

    lines.append("## Documents Received")
    if data["documents_received"]:
        for doc in data["documents_received"]:
            lines.append(f"- [x] {_format_doc_label(doc)} (`{doc}`)")
    else:
        lines.append("- None recorded")
    lines.append("")

    lines.append("## Documents Missing")
    if data["documents_missing"]:
        for doc in data["documents_missing"]:
            lines.append(f"- [ ] {_format_doc_label(doc)} (`{doc}`)")
    else:
        lines.append("- None — all expected documents are present")
    lines.append("")

    lines.append("## Plain-Language Findings")
    if data["plain_language_findings"]:
        for idx, item in enumerate(data["plain_language_findings"], 1):
            lines.append(f"### {idx}. [{item['status_label']}] {item['title']}")
            lines.append(f"- **What we found:** {item['summary']}")
            lines.append(f"- **Next step:** {item['next_step']}")
            if item["documents"]:
                lines.append(f"- **Documents:** {', '.join(item['documents'])}")
            lines.append("")
    else:
        lines.append("- No findings recorded.\n")

    lines.append("## Warnings")
    if data["warnings"]:
        for w in data["warnings"]:
            lines.append(f"- **{w['title']}** ({w['status_label']}): {w['summary']}")
    else:
        lines.append("- No warnings.")
    lines.append("")

    lines.append("## Uncertain Fields")
    if data["uncertain_fields"]:
        for u in data["uncertain_fields"]:
            lines.append(
                f"- `{u.get('document_type', 'DOCUMENT')}` / `{u.get('field_name', 'field')}`: "
                f"{u.get('reason', 'Needs verification')}"
            )
    else:
        lines.append("- No uncertain fields.")
    lines.append("")

    lines.append("## Manual Corrections")
    if data["manual_corrections"]:
        for c in data["manual_corrections"]:
            doc = c.get("document_type", "DOCUMENT")
            fld = c.get("field_name", "field")
            note = c.get("note", c.get("reason", "Manual correction recorded"))
            lines.append(f"- `{doc}` / `{fld}`: {note}")
    else:
        lines.append("- No manual corrections recorded.")
    lines.append("")

    lines.append("---")
    lines.append(
        "> **Note:** DocuReady is an offline pre-submission readiness helper, not an official government portal."
    )
    return "\n".join(lines)


def build_missing_document_checklist_dict(
    result: AuditResult,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
) -> Dict[str, Any]:
    """Builds a structured missing-document checklist dictionary."""
    ctx = _coerce_context(context)
    ctx_checklist = ctx.model_copy(update={"check_mode": CheckMode.MISSING_DOCUMENT_CHECKLIST})
    return build_applicant_report_dict(
        result,
        context=ctx_checklist,
        redact=redact,
        canonical=canonical,
    )


def generate_missing_document_checklist_markdown(
    result: AuditResult,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
) -> str:
    """Generates a Markdown missing-document checklist for an application packet."""
    data = build_missing_document_checklist_dict(
        result,
        context=context,
        redact=redact,
        canonical=canonical,
    )
    lines: List[str] = []
    lines.append("# DocuReady Missing-Document Checklist")
    lines.append(f"- **Packet ID:** `{data['packet_id']}`")
    lines.append(f"- **Scheme:** {data['scheme_name']}")
    lines.append(f"- **Check Mode:** {data['check_mode_label']} (`{data['check_mode']}`)")
    if not canonical and "timestamp" in data:
        lines.append(f"- **Timestamp:** {data['timestamp']}")
    lines.append("")
    lines.append("## Document Checklist")
    for item in data["missing_document_checklist"]:
        mark = "x" if item["received"] else " "
        lines.append(f"- [{mark}] {item['label']} (`{item['document']}`) — **{item['status']}**")
    if not data["missing_document_checklist"]:
        lines.append("- No documents listed.")
    lines.append("")
    return "\n".join(lines)


def export_applicant_report_json(
    result: AuditResult,
    output_path: str,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
) -> str:
    """Exports the applicant-friendly report as JSON."""
    data = build_applicant_report_dict(result, context=context, redact=redact, canonical=canonical)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    return output_path


def export_applicant_report_markdown(
    result: AuditResult,
    output_path: str,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
) -> str:
    """Exports the applicant-friendly report as Markdown."""
    md = generate_applicant_report_markdown(result, context=context, redact=redact, canonical=canonical)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(md)
    return output_path


# ---------------------------------------------------------------------------
# Detailed Technical Validation Reports
# ---------------------------------------------------------------------------


def build_technical_report_dict(
    result: AuditResult,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
    include_raw_ocr: bool = False,
) -> Dict[str, Any]:
    """
    Builds a detailed technical validation report dictionary containing:
    rule IDs, cross-document mismatches, evidence provenance references
    (page/field/confidence), readiness breakdown, and scheme-rule metadata,
    without leaking PII or temp paths when redact=True.
    """
    ctx = _coerce_context(context)
    received, missing = _collect_documents_received_and_missing(result, ctx)
    uncertain = _collect_uncertain_fields(result, ctx)
    scheme_rule = _collect_scheme_rule_metadata(result, ctx)
    review_status = _resolve_review_status(result, ctx)

    public_dict = result.to_public_dict(canonical=canonical)
    findings_payload = public_dict.get("findings", [])

    # Enrich evidence provenance with confidence & normalize structure
    for item, finding in zip(findings_payload, result.findings):
        ev_list: List[Dict[str, Any]] = []
        for ev in finding.evidence:
            ev_list.append(
                {
                    "document_type": ev.document_type,
                    "file_name": ev.file_name,
                    "page_number": ev.page_number,
                    "bounding_box": ev.bounding_box,
                    "extracted_field": ev.extracted_field,
                    "extraction_method": ev.extraction_method,
                    "ocr_confidence": ev.ocr_confidence,
                    "confidence": ev.ocr_confidence,
                    "raw_snippet": ev.raw_snippet,
                }
            )
        item["evidence"] = ev_list

    cross_doc_mismatches = [
        item
        for item, finding in zip(findings_payload, result.findings)
        if len(finding.documents_involved) >= 2
        and finding.resolved_status in (Status.FAIL, Status.WARN, Status.REVIEW)
    ]

    readiness_breakdown = {
        "readiness": result.readiness.value,
        "readiness_score": result.readiness_score,
        "total_penalty": sum(f.penalty for f in result.findings),
        "summary_counts": result.v2_summary_counts,
        "documents_received": received,
        "documents_missing": missing,
    }

    payload: Dict[str, Any] = {
        "report_type": "technical_validation",
        "packet_id": result.packet_id,
        "check_mode": ctx.check_mode.value,
        "check_mode_label": CHECK_MODE_LABELS[ctx.check_mode],
        "scheme_name": result.scheme_name,
        "scheme_rule": scheme_rule,
        "review_status": review_status,
        "readiness_breakdown": readiness_breakdown,
        "cross_doc_mismatches": cross_doc_mismatches,
        "findings": findings_payload,
        "uncertain_fields": uncertain,
        "manual_corrections": [dict(c) for c in ctx.manual_corrections],
    }
    if not canonical:
        payload["timestamp"] = result.timestamp
        payload["execution_time_ms"] = result.execution_time_ms

    if redact:
        payload = redact_audit_result_dict(payload, include_raw_ocr=include_raw_ocr)
    return payload


def generate_technical_report_markdown(
    result: AuditResult,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
    include_raw_ocr: bool = False,
) -> str:
    """Generates a detailed technical validation Markdown report."""
    data = build_technical_report_dict(
        result,
        context=context,
        redact=redact,
        canonical=canonical,
        include_raw_ocr=include_raw_ocr,
    )
    scheme_rule = data["scheme_rule"]
    breakdown = data["readiness_breakdown"]

    lines: List[str] = []
    lines.append("# DocuReady Technical Validation Report")
    if redact:
        lines.append("> *Privacy Notice: PII, raw OCR text, and local/temp filesystem paths are redacted.*")
    lines.append("")
    lines.append(f"- **Packet ID:** `{data['packet_id']}`")
    lines.append(f"- **Check Mode:** {data['check_mode_label']} (`{data['check_mode']}`)")
    lines.append(f"- **Scheme:** {data['scheme_name']}")
    lines.append(f"- **Scheme Rule Reference:** {scheme_rule['reference']}")
    lines.append(f"- **Scheme Rule Version:** `{scheme_rule['version']}`")
    lines.append(f"- **Scheme Rule Approval State:** `{scheme_rule['approval_state']}`")
    lines.append(f"- **Review Status:** `{data['review_status']}`")
    if not canonical:
        lines.append(f"- **Timestamp:** {data.get('timestamp', '')}")
        lines.append(f"- **Execution Time:** {data.get('execution_time_ms', 0.0):.1f} ms")
    lines.append("")

    lines.append("## Readiness Breakdown")
    lines.append(f"- **Readiness:** `{breakdown['readiness']}`")
    lines.append(f"- **Readiness Score:** `{breakdown['readiness_score']} / 100`")
    lines.append(f"- **Total Penalty:** `{breakdown['total_penalty']}`")
    for status_key, count in breakdown["summary_counts"].items():
        lines.append(f"- **{status_key}:** {count}")
    lines.append("")

    lines.append("## Cross-Document Mismatches")
    if data["cross_doc_mismatches"]:
        for m in data["cross_doc_mismatches"]:
            docs = ", ".join(m.get("documents_involved", []))
            lines.append(
                f"- `{m['rule_id']}` [{m['status']}] ({docs}): {m['message']}"
            )
    else:
        lines.append("- None detected.")
    lines.append("")

    lines.append("## Findings & Evidence Provenance")
    for idx, f in enumerate(data["findings"], 1):
        lines.append(f"### {idx}. `{f['rule_id']}` [{f['status']}] {f['rule_name']} (-{f['penalty']} pts)")
        lines.append(f"- **Reason Code:** `{f['reason_code']}` | **Severity:** `{f['severity']}` | **Field:** `{f['field']}`")
        lines.append(f"- **Documents Involved:** {', '.join(f.get('documents_involved', []))}")
        lines.append(f"- **Message:** {f['message']}")
        lines.append(f"- **Statutory Reference:** *{f['statutory_reference']}*")
        if f.get("evidence"):
            lines.append("- **Evidence Provenance:**")
            for ev in f["evidence"]:
                conf_str = f"{ev['ocr_confidence']:.2f}" if ev.get("ocr_confidence") is not None else "N/A"
                lines.append(
                    f"  - `{ev['document_type']}` | file=`{ev.get('file_name', '')}` | "
                    f"page={ev.get('page_number', 1)} | field=`{ev.get('extracted_field', '')}` | "
                    f"method=`{ev.get('extraction_method', '')}` | confidence={conf_str} | "
                    f"snippet={ev.get('raw_snippet', '')}"
                )
        lines.append(f"- **Remediation:** {f['remediation']}\n")

    return "\n".join(lines)


def export_technical_report_json(
    result: AuditResult,
    output_path: str,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
    include_raw_ocr: bool = False,
) -> str:
    """Exports the detailed technical validation report as JSON."""
    data = build_technical_report_dict(
        result,
        context=context,
        redact=redact,
        canonical=canonical,
        include_raw_ocr=include_raw_ocr,
    )
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    return output_path


def export_technical_report_markdown(
    result: AuditResult,
    output_path: str,
    context: Optional[Union[ReportContext, Dict[str, Any]]] = None,
    redact: bool = True,
    canonical: bool = False,
    include_raw_ocr: bool = False,
) -> str:
    """Exports the detailed technical validation report as Markdown."""
    md = generate_technical_report_markdown(
        result,
        context=context,
        redact=redact,
        canonical=canonical,
        include_raw_ocr=include_raw_ocr,
    )
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(md)
    return output_path
