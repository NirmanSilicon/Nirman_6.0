"""Explainable application readiness summary and Markdown renderer.

Builds privacy-redacted preparation reports from public audit dictionaries
across `single_document`, `grouped_documents`, and `welfare_scheme` modes.
"""

from __future__ import annotations

import platform
import re
from collections.abc import Mapping
from typing import Any, Dict, Iterable, List, Optional, Tuple

from docuready import __version__ as DOCUREADY_VERSION
from docuready.domain.enums import Readiness, Status
from docuready.domain.models import DOC_TYPE_LABELS
from docuready.outcome.resolver import resolve_readiness
from docuready.report.redact import redact_field_value, redact_text_pii

DISCLAIMER = (
    "Advisory preparation aid only; readiness score is not an approval "
    "probability or official eligibility decision."
)

VALID_CHECK_MODES = ("single_document", "grouped_documents", "welfare_scheme")

_MODE_DESCRIPTIONS: Dict[str, str] = {
    "single_document": "Single Document Check (file integrity, extraction quality, and single-document rules)",
    "grouped_documents": "Grouped Documents Check (cross-document consistency without mandatory scheme checklist)",
    "welfare_scheme": "Welfare Scheme Check (full mandatory document checklist, scheme rules, and cross-document checks)",
}

_DOC_LABELS: Dict[str, str] = {
    (dt.value if hasattr(dt, "value") else str(dt)): label
    for dt, label in DOC_TYPE_LABELS.items()
}

_SCHEME_ONLY_RULES = frozenset({"RULE-DOC-01", "RULE-INC-01", "RULE-INC-CEIL-PASS"})

_UNCERTAIN_REASON_CODES = frozenset(
    {"EVIDENCE_UNCERTAIN", "CANNOT_CONFIRM", "INSUFFICIENT_DATA"}
)

_UNCERTAIN_EVIDENCE_STATES = frozenset(
    {
        "UNCERTAIN",
        "AMBIGUOUS",
        "LOW_CONFIDENCE",
        "NOT_FOUND",
        "UNREADABLE",
        "CONFLICTING",
        "PROVISIONAL",
        "OCR_EXTRACTED",
    }
)

_VALUE_CORRECTION_KEYS = frozenset(
    {
        "old_value",
        "new_value",
        "value",
        "corrected_value",
        "raw_value",
        "previous_value",
        "updated_value",
        "original_ocr_value",
        "original_value",
        "ocr_value",
    }
)

_STRUCTURAL_CORRECTION_KEYS = frozenset(
    {
        "field",
        "field_name",
        "document_type",
        "doc_type",
        "slot",
        "rule_id",
        "action",
        "status",
        "timestamp",
        "correction_id",
        "source",
    }
)

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")

_RAW_OCR_DIAG_KEYS = frozenset({"raw_text", "ocr_text", "raw_ocr_text", "raw_snippet"})
_PATH_DIAG_KEYS = frozenset(
    {"file_path", "source_path", "temp_path", "local_path", "packet_dir", "upload_path"}
)


def _safe_text(value: Any) -> str:
    """Convert any value to string and route through redact_text_pii."""
    if value is None:
        return ""
    text = redact_text_pii(str(value))
    return _EMAIL_RE.sub("[REDACTED EMAIL]", text)


def _redact_field_safe(field_name: str, value: Any) -> Any:
    """Apply field-aware redaction and freeform PII sanitization."""
    if value is None:
        return None
    if "email" in field_name.lower():
        return "[REDACTED EMAIL]"
    return _safe_text(redact_field_value(field_name, value))


def _safe_basename(path_value: Any) -> str:
    """Return only the sanitized basename for a file reference."""
    if not path_value:
        return ""
    normalized = str(path_value).replace("\\", "/").rstrip("/")
    basename = normalized.split("/")[-1] if normalized else ""
    return _safe_text(basename)


def _format_doc_label(doc_type: str) -> str:
    safe_dt = _safe_text(doc_type)
    friendly = _DOC_LABELS.get(safe_dt)
    if friendly:
        return f"{friendly} ({safe_dt})"
    return safe_dt


def _dedupe_preserve_order(items: Iterable[str]) -> List[str]:
    seen = set()
    result: List[str] = []
    for item in items:
        if item and item not in seen:
            seen.add(item)
            result.append(item)
    return result


def _validate_check_mode(check_mode: str) -> str:
    if not isinstance(check_mode, str) or check_mode not in VALID_CHECK_MODES:
        raise ValueError(
            f"Unsupported check_mode {check_mode!r}; expected one of {VALID_CHECK_MODES}."
        )
    return check_mode


def _is_missing_finding(finding: Mapping[str, Any]) -> bool:
    status = str(finding.get("status", "")).upper()
    reason_code = str(finding.get("reason_code", "")).upper()
    rule_id = str(finding.get("rule_id", "")).upper()
    return status == Status.MISSING.value or reason_code == "DOC_ABSENT" or rule_id == "RULE-DOC-01"


def _filter_findings_for_mode(
    findings: List[Dict[str, Any]], check_mode: str
) -> Tuple[List[Dict[str, Any]], bool]:
    """Filter raw findings to those applicable for the requested check_mode."""
    if check_mode == "welfare_scheme":
        return list(findings), False

    filtered: List[Dict[str, Any]] = []
    for f in findings:
        rule_id = str(f.get("rule_id", "")).upper()
        docs_involved = f.get("documents_involved") or []
        if check_mode == "single_document":
            if rule_id in _SCHEME_ONLY_RULES or _is_missing_finding(f):
                continue
            if len(docs_involved) >= 2:
                continue
            filtered.append(f)
        elif check_mode == "grouped_documents":
            if rule_id in _SCHEME_ONLY_RULES or _is_missing_finding(f):
                continue
            filtered.append(f)

    return filtered, len(filtered) != len(findings)


def _extract_doc_identifier(entry: Any) -> Optional[str]:
    if isinstance(entry, str):
        val = entry.strip()
        return _safe_text(val) if val else None
    if isinstance(entry, Mapping):
        for key in ("document_type", "doc_type", "slot", "slot_id", "file_name"):
            val = entry.get(key)
            if val:
                return _safe_text(str(val).strip())
    return None


def _extract_missing_documents(
    public_audit: Mapping[str, Any],
    all_findings: List[Dict[str, Any]],
    check_mode: str,
) -> List[str]:
    if check_mode in ("single_document", "grouped_documents"):
        return []

    missing: List[str] = []

    explicit_missing = public_audit.get("missing_expected_documents")
    if isinstance(explicit_missing, list):
        for item in explicit_missing:
            ident = _extract_doc_identifier(item)
            if ident:
                missing.append(ident)

    for f in all_findings:
        if _is_missing_finding(f):
            docs_involved = f.get("documents_involved") or []
            if docs_involved:
                for dt in docs_involved:
                    missing.append(_safe_text(dt))
            elif f.get("field") and str(f.get("field")).upper() != "MANDATORY_DOCUMENT":
                missing.append(_safe_text(f["field"]))

    slot_statuses = public_audit.get("slot_statuses")
    if isinstance(slot_statuses, list):
        for slot in slot_statuses:
            if not isinstance(slot, Mapping):
                continue
            state = str(slot.get("state", slot.get("status", ""))).upper()
            required = slot.get("required", True)
            if required and state in ("MISSING", "ABSENT"):
                ident = _extract_doc_identifier(slot)
                if ident:
                    missing.append(ident)

    docs_map = public_audit.get("documents")
    if isinstance(docs_map, Mapping):
        for doc_key, doc_info in docs_map.items():
            if isinstance(doc_info, Mapping) and str(doc_info.get("status", "")).upper() == "MISSING":
                missing.append(_safe_text(doc_info.get("doc_type") or doc_key))

    return _dedupe_preserve_order(missing)


def _extract_documents_received(
    public_audit: Mapping[str, Any],
    findings: List[Dict[str, Any]],
    missing_docs: List[str],
) -> List[str]:
    received: List[str] = []
    missing_set = set(missing_docs)

    explicit_received = public_audit.get("documents_received")
    if isinstance(explicit_received, list):
        for item in explicit_received:
            ident = _extract_doc_identifier(item)
            if ident:
                received.append(ident)
        return _dedupe_preserve_order(received)

    docs_obj = public_audit.get("documents")
    if isinstance(docs_obj, Mapping):
        for doc_key, doc_info in docs_obj.items():
            if isinstance(doc_info, Mapping):
                if str(doc_info.get("status", "")).upper() == "MISSING":
                    continue
                received.append(_safe_text(doc_info.get("doc_type") or doc_key))
            else:
                received.append(_safe_text(doc_key))
    elif isinstance(docs_obj, list):
        for item in docs_obj:
            if isinstance(item, Mapping) and str(item.get("status", "")).upper() == "MISSING":
                continue
            ident = _extract_doc_identifier(item)
            if ident:
                received.append(ident)

    slot_statuses = public_audit.get("slot_statuses")
    if isinstance(slot_statuses, list):
        for slot in slot_statuses:
            if not isinstance(slot, Mapping):
                continue
            state = str(slot.get("state", slot.get("status", ""))).upper()
            if state not in ("MISSING", "ABSENT", ""):
                ident = _extract_doc_identifier(slot)
                if ident:
                    received.append(ident)

    doc_slots = public_audit.get("document_slots")
    if isinstance(doc_slots, Mapping):
        for slot_key, slot_info in doc_slots.items():
            if isinstance(slot_info, Mapping) and str(slot_info.get("status", "")).upper() == "MISSING":
                continue
            received.append(_safe_text(slot_key))

    for f in findings:
        if _is_missing_finding(f):
            continue
        for ev in f.get("evidence") or []:
            if isinstance(ev, Mapping) and ev.get("document_type"):
                received.append(_safe_text(ev["document_type"]))
        for dt in f.get("documents_involved") or []:
            safe_dt = _safe_text(dt)
            if safe_dt and safe_dt not in missing_set:
                received.append(safe_dt)

    return _dedupe_preserve_order(received)


def _extract_uncertain_fields(
    public_audit: Mapping[str, Any],
    findings: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    uncertain: List[Dict[str, Any]] = []
    seen_keys = set()

    def _add(entry: Dict[str, Any]) -> None:
        key = (
            entry.get("field", ""),
            tuple(entry.get("documents_involved", [])),
            entry.get("rule_id", ""),
        )
        if key not in seen_keys:
            seen_keys.add(key)
            uncertain.append(entry)

    explicit = public_audit.get("uncertain_fields")
    if isinstance(explicit, list):
        for item in explicit:
            if isinstance(item, str):
                field_name = _safe_text(item)
                _add(
                    {
                        "field": field_name,
                        "document_type": "UNKNOWN",
                        "documents_involved": [],
                        "rule_id": "",
                        "reason_code": "EVIDENCE_UNCERTAIN",
                        "reason": "Field flagged as uncertain.",
                    }
                )
            elif isinstance(item, Mapping):
                docs_inv = [
                    _safe_text(d) for d in (item.get("documents_involved") or []) if d
                ]
                doc_type = _safe_text(
                    item.get("document_type")
                    or (docs_inv[0] if docs_inv else "UNKNOWN")
                )
                if not docs_inv and doc_type != "UNKNOWN":
                    docs_inv = [doc_type]
                _add(
                    {
                        "field": _safe_text(item.get("field") or item.get("field_name") or "UNKNOWN"),
                        "document_type": doc_type,
                        "documents_involved": docs_inv,
                        "rule_id": _safe_text(item.get("rule_id") or ""),
                        "reason_code": _safe_text(item.get("reason_code") or "EVIDENCE_UNCERTAIN"),
                        "reason": _safe_text(
                            item.get("reason")
                            or item.get("uncertainty_reason")
                            or item.get("message")
                            or "Evidence requires human verification."
                        ),
                    }
                )

    docs_obj = public_audit.get("documents")
    if isinstance(docs_obj, Mapping):
        for doc_key, doc_info in docs_obj.items():
            if not isinstance(doc_info, Mapping):
                continue
            fields = doc_info.get("fields")
            if not isinstance(fields, Mapping):
                continue
            doc_type = _safe_text(doc_info.get("doc_type") or doc_key)
            for fname, fobj in fields.items():
                if not isinstance(fobj, Mapping):
                    continue
                ev_state = str(fobj.get("evidence_state", "")).upper()
                is_unc = bool(fobj.get("is_uncertain")) or ev_state in _UNCERTAIN_EVIDENCE_STATES
                if is_unc:
                    _add(
                        {
                            "field": _safe_text(fobj.get("field_name") or fname),
                            "document_type": doc_type,
                            "documents_involved": [doc_type],
                            "rule_id": "",
                            "reason_code": _safe_text(ev_state or "EVIDENCE_UNCERTAIN"),
                            "reason": _safe_text(
                                fobj.get("uncertainty_reason")
                                or "Extracted field confidence or evidence state requires review."
                            ),
                        }
                    )

    for f in findings:
        if _is_missing_finding(f):
            continue
        status = str(f.get("status", "")).upper()
        reason_code = str(f.get("reason_code", "")).upper()
        rule_id = str(f.get("rule_id", "")).upper()
        field_name = str(f.get("field", ""))
        match_grade = str(f.get("match_grade") or "").upper()

        is_uncertain_finding = (
            reason_code in _UNCERTAIN_REASON_CODES
            or "UNCERTAIN" in rule_id
            or "UNCERTAIN" in field_name.upper()
            or match_grade in ("AMBIGUOUS", "MISSING", "INCOMPARABLE")
            or (status in ("REVIEW", "UNKNOWN") and reason_code != "WRONG_DOCUMENT_TYPE")
        )
        if not is_uncertain_finding:
            continue

        docs_inv = [_safe_text(d) for d in (f.get("documents_involved") or []) if d]
        doc_type = docs_inv[0] if docs_inv else "UNKNOWN"
        if doc_type == "UNKNOWN":
            for ev in f.get("evidence") or []:
                if isinstance(ev, Mapping) and ev.get("document_type"):
                    doc_type = _safe_text(ev["document_type"])
                    docs_inv = [doc_type]
                    break

        _add(
            {
                "field": _safe_text(field_name or "UNKNOWN"),
                "document_type": doc_type,
                "documents_involved": docs_inv,
                "rule_id": _safe_text(f.get("rule_id") or ""),
                "reason_code": _safe_text(reason_code or "EVIDENCE_UNCERTAIN"),
                "reason": _safe_text(f.get("message") or "Evidence is uncertain and requires human review."),
            }
        )

    return uncertain


def _extract_cross_document_mismatches(
    findings: List[Dict[str, Any]],
    check_mode: str,
) -> List[Dict[str, Any]]:
    if check_mode == "single_document":
        return []

    mismatches: List[Dict[str, Any]] = []
    seen = set()
    for f in findings:
        if _is_missing_finding(f):
            continue
        status = str(f.get("status", "")).upper()
        if status in (Status.PASS.value, Status.NOT_APPLICABLE.value):
            continue

        docs_inv = [_safe_text(d) for d in (f.get("documents_involved") or []) if d]
        rule_id = str(f.get("rule_id", "")).upper()
        field_name = str(f.get("field", "")).upper()
        reason_code = str(f.get("reason_code", "")).upper()
        match_grade = str(f.get("match_grade") or "").upper()

        is_cross_doc = len(docs_inv) >= 2 and (
            status in (Status.FAIL.value, Status.WARN.value)
            or match_grade == "CONFLICT"
            or reason_code in ("DEFECT_CONFIRMED", "DEFECT_PROBABLE", "WRONG_DOCUMENT_TYPE")
            or "MISMATCH" in rule_id
            or "MISMATCH" in field_name
            or "CONFLICT" in field_name
            or "DUP" in rule_id
        )
        is_slot_mismatch = reason_code == "WRONG_DOCUMENT_TYPE" or "SLOT" in field_name

        if not (is_cross_doc or is_slot_mismatch):
            continue

        key = (rule_id, field_name, tuple(docs_inv))
        if key in seen:
            continue
        seen.add(key)

        mismatches.append(
            {
                "rule_id": _safe_text(f.get("rule_id") or ""),
                "field": _safe_text(f.get("field") or ""),
                "status": _safe_text(status),
                "severity": _safe_text(f.get("severity") or ""),
                "documents_involved": docs_inv,
                "reason_code": _safe_text(reason_code),
                "match_grade": _safe_text(match_grade) if match_grade else None,
                "message": _safe_text(f.get("message") or ""),
                "remediation": _safe_text(f.get("remediation") or ""),
            }
        )

    return mismatches


def _sanitize_corrections(corrections: Optional[List[Dict[str, Any]]]) -> List[Dict[str, Any]]:
    if not corrections:
        return []

    sanitized_list: List[Dict[str, Any]] = []
    for corr in corrections:
        if not isinstance(corr, Mapping):
            continue
        target_field = str(corr.get("field") or corr.get("field_name") or "value")
        clean_entry: Dict[str, Any] = {}
        for k, v in corr.items():
            safe_k = _safe_text(k)
            if v is None:
                clean_entry[safe_k] = None
            elif isinstance(v, (bool, int, float)):
                if k in _VALUE_CORRECTION_KEYS:
                    clean_entry[safe_k] = _redact_field_safe(target_field, v)
                else:
                    clean_entry[safe_k] = v
            elif isinstance(v, list):
                clean_entry[safe_k] = [_safe_text(item) for item in v]
            elif k in _VALUE_CORRECTION_KEYS:
                clean_entry[safe_k] = _redact_field_safe(target_field, v)
            elif k in _STRUCTURAL_CORRECTION_KEYS:
                clean_entry[safe_k] = _safe_text(v)
            else:
                # Apply field-aware masking if key itself looks like PII, then redact_text_pii
                clean_entry[safe_k] = _redact_field_safe(str(k), v)
        sanitized_list.append(clean_entry)
    return sanitized_list


def _compute_status_counts(findings: List[Dict[str, Any]]) -> Dict[str, int]:
    counts = {status.value: 0 for status in Status}
    for f in findings:
        raw_status = str(f.get("status", Status.REVIEW.value)).upper()
        if raw_status == "UNKNOWN":
            raw_status = Status.REVIEW.value
        if raw_status in counts:
            counts[raw_status] += 1
        else:
            counts[Status.REVIEW.value] += 1
    return counts


def _build_next_actions(
    check_mode: str,
    documents_received: List[str],
    missing_docs: List[str],
    findings: List[Dict[str, Any]],
    uncertain_fields: List[Dict[str, Any]],
    mismatches: List[Dict[str, Any]],
    corrections_applied: List[Dict[str, Any]],
    human_review_required: bool,
) -> List[str]:
    actions: List[str] = []

    if not documents_received and check_mode != "welfare_scheme":
        actions.append("Upload at least one legible document to perform this check.")

    for doc_type in missing_docs:
        actions.append(f"Obtain and upload missing required document: {_format_doc_label(doc_type)}.")

    for f in findings:
        status = str(f.get("status", "")).upper()
        if status in (Status.PASS.value, Status.NOT_APPLICABLE.value):
            continue
        if _is_missing_finding(f):
            continue
        remediation = _safe_text(f.get("remediation") or "").strip()
        if remediation and remediation.lower() not in ("no action required.", "none"):
            actions.append(remediation)

    for mm in mismatches:
        docs_str = ", ".join(mm.get("documents_involved") or [])
        rem = mm.get("remediation") or ""
        if rem:
            actions.append(rem)
        elif docs_str:
            actions.append(
                f"Resolve mismatch on {mm.get('field', 'field')} across {docs_str}."
            )

    for unc in uncertain_fields:
        doc_label = _format_doc_label(unc.get("document_type", "document"))
        actions.append(
            f"Verify uncertain field {unc.get('field', 'UNKNOWN')} in {doc_label} and re-upload a clearer copy if needed."
        )

    if corrections_applied and human_review_required:
        actions.append(
            "Re-run the readiness check after applying human corrections to verify updated packet status."
        )

    if not actions:
        if not human_review_required and documents_received:
            actions.append(
                "No pre-submission discrepancies found; review the checklist and proceed to official portal submission."
            )
        else:
            actions.append("Complete human review of the packet before official submission.")

    return _dedupe_preserve_order(_safe_text(a) for a in actions)


def build_readiness_summary(
    public_audit: dict,
    check_mode: str = "welfare_scheme",
    corrections: list[dict] | None = None,
) -> dict:
    """Build an explainable, PII-redacted preparation report from a public audit dict.

    Args:
        public_audit: Dictionary produced by ``AuditResult.to_public_dict()``
            (or a redacted/enriched public audit payload).
        check_mode: One of ``"single_document"``, ``"grouped_documents"``,
            or ``"welfare_scheme"``.
        corrections: Optional list of human correction records applied/recorded.

    Returns:
        Structured summary dictionary containing preparation metrics, findings
        counts, uncertain fields, cross-document mismatches, human review flags,
        recommended actions, and the mandatory non-approval disclaimer.
    """
    if hasattr(public_audit, "to_public_dict") and not isinstance(public_audit, Mapping):
        public_audit = public_audit.to_public_dict()
    if not isinstance(public_audit, Mapping):
        raise TypeError("public_audit must be a mapping/dict.")

    mode = _validate_check_mode(check_mode)

    raw_findings = [
        dict(f) for f in (public_audit.get("findings") or []) if isinstance(f, Mapping)
    ]
    filtered_findings, was_filtered = _filter_findings_for_mode(raw_findings, mode)

    missing_expected_documents = _extract_missing_documents(
        public_audit, raw_findings, mode
    )
    documents_received = _extract_documents_received(
        public_audit, filtered_findings, missing_expected_documents
    )
    uncertain_fields = _extract_uncertain_fields(public_audit, filtered_findings)
    cross_document_mismatches = _extract_cross_document_mismatches(
        filtered_findings, mode
    )
    human_corrections_applied = _sanitize_corrections(corrections)
    status_counts = _compute_status_counts(filtered_findings)

    # Determine overall readiness status and score safely
    if was_filtered or not public_audit.get("overall_status"):
        statuses_for_readiness = [
            Status.REVIEW.value
            if str(f.get("status", "")).upper() == "UNKNOWN"
            else str(f.get("status", Status.REVIEW.value)).upper()
            for f in filtered_findings
        ]
        overall_status = resolve_readiness(statuses_for_readiness).value
        readiness_score = max(
            0, 100 - sum(int(f.get("penalty", 0) or 0) for f in filtered_findings)
        )
    else:
        overall_status = _safe_text(
            public_audit.get("overall_status") or public_audit.get("readiness") or Readiness.NEEDS_CHECKS.value
        )
        raw_score = public_audit.get("readiness_score")
        readiness_score = int(raw_score) if raw_score is not None else 0

    adverse_statuses = {
        Status.REVIEW.value,
        Status.WARN.value,
        Status.FAIL.value,
        Status.MISSING.value,
        "UNKNOWN",
    }
    has_adverse_finding = any(
        str(f.get("status", "")).upper() in adverse_statuses for f in filtered_findings
    )
    human_review_required = bool(
        has_adverse_finding
        or uncertain_fields
        or cross_document_mismatches
        or missing_expected_documents
        or len(filtered_findings) == 0
        or overall_status != Readiness.NO_ISSUES_FOUND.value
    )

    next_recommended_actions = _build_next_actions(
        check_mode=mode,
        documents_received=documents_received,
        missing_docs=missing_expected_documents,
        findings=filtered_findings,
        uncertain_fields=uncertain_fields,
        mismatches=cross_document_mismatches,
        corrections_applied=human_corrections_applied,
        human_review_required=human_review_required,
    )

    default_scheme = {
        "single_document": "Single Document Check",
        "grouped_documents": "Grouped Document Check",
        "welfare_scheme": "Welfare Scheme Readiness Check",
    }[mode]

    findings_digest = [
        {
            "rule_id": _safe_text(f.get("rule_id") or ""),
            "rule_name": _safe_text(f.get("rule_name") or ""),
            "status": _safe_text(f.get("status") or ""),
            "severity": _safe_text(f.get("severity") or ""),
            "field": _safe_text(f.get("field") or ""),
            "reason_code": _safe_text(f.get("reason_code") or ""),
            "documents_involved": [
                _safe_text(d) for d in (f.get("documents_involved") or []) if d
            ],
            "message": _safe_text(f.get("message") or ""),
            "remediation": _safe_text(f.get("remediation") or ""),
        }
        for f in filtered_findings
    ]

    summary: Dict[str, Any] = {
        "check_mode": mode,
        "mode_description": _MODE_DESCRIPTIONS[mode],
        "packet_id": _safe_text(public_audit.get("packet_id") or "UNKNOWN"),
        "scheme_name": _safe_text(public_audit.get("scheme_name") or default_scheme),
        "as_of": _safe_text(public_audit.get("as_of")) if public_audit.get("as_of") else None,
        "readiness_score": readiness_score,
        "overall_status": overall_status,
        "status_counts": status_counts,
        "documents_received": documents_received,
        "missing_expected_documents": missing_expected_documents,
        "validation_findings_count": len(filtered_findings),
        "uncertain_fields": uncertain_fields,
        "cross_document_mismatches": cross_document_mismatches,
        "human_review_required": human_review_required,
        "human_corrections_applied": human_corrections_applied,
        "next_recommended_actions": next_recommended_actions,
        "findings_summary": findings_digest,
        "disclaimer": DISCLAIMER,
    }
    return summary


def render_readiness_markdown(summary: dict) -> str:
    """Render a readiness summary dictionary into applicant-friendly and technical Markdown."""
    if not isinstance(summary, Mapping):
        raise TypeError("summary must be a mapping/dict.")

    mode = _safe_text(summary.get("check_mode") or "welfare_scheme")
    mode_desc = _safe_text(
        summary.get("mode_description")
        or _MODE_DESCRIPTIONS.get(mode, "Document Preparation Check")
    )
    packet_id = _safe_text(summary.get("packet_id") or "UNKNOWN")
    scheme_name = _safe_text(summary.get("scheme_name") or "Document Check")
    as_of = _safe_text(summary.get("as_of")) if summary.get("as_of") else None
    score = summary.get("readiness_score")
    overall_status = _safe_text(summary.get("overall_status") or "NEEDS_CHECKS")
    human_review = bool(summary.get("human_review_required", True))

    docs_received = [_safe_text(d) for d in (summary.get("documents_received") or [])]
    missing_docs = [
        _safe_text(d) for d in (summary.get("missing_expected_documents") or [])
    ]
    findings_count = int(summary.get("validation_findings_count", 0))
    status_counts = summary.get("status_counts") or {}
    uncertain_fields = summary.get("uncertain_fields") or []
    mismatches = summary.get("cross_document_mismatches") or []
    corrections = summary.get("human_corrections_applied") or []
    actions = [_safe_text(a) for a in (summary.get("next_recommended_actions") or [])]
    disclaimer = _safe_text(summary.get("disclaimer") or DISCLAIMER)

    status_friendly = {
        "NO_ISSUES_FOUND": "No Issues Found in Pre-Check",
        "NEEDS_CHECKS": "Human Checks Needed Before Submission",
        "NOT_READY": "Action Required Before Submission",
    }.get(overall_status, overall_status)

    lines: List[str] = []
    lines.append("# DocuReady Preparation & Readiness Report")
    lines.append("")
    lines.append(f"> **Advisory Notice:** {disclaimer}")
    lines.append("")

    # Section 1: Applicant-Friendly Overview
    lines.append("## Applicant Summary")
    lines.append(f"- **Check Mode:** {mode_desc}")
    lines.append(f"- **Scope / Scheme:** {scheme_name}")
    lines.append(f"- **Preparation Status:** {status_friendly}")
    if score is not None:
        lines.append(f"- **Preparation Score:** {score} / 100 *(preparation aid only; not an approval probability)*")
    lines.append(f"- **Human Review Required:** {'Yes' if human_review else 'No'}")
    lines.append("")

    lines.append("### Documents Received")
    if docs_received:
        for doc in docs_received:
            lines.append(f"- {_format_doc_label(doc)}")
    else:
        lines.append("- None recorded")
    lines.append("")

    lines.append("### Missing Expected Documents")
    if mode in ("single_document", "grouped_documents"):
        lines.append(f"- Not applicable in `{mode}` mode (no mandatory scheme checklist enforced).")
    elif missing_docs:
        for doc in missing_docs:
            lines.append(f"- {_format_doc_label(doc)}")
    else:
        lines.append("- None")
    lines.append("")

    lines.append("### Next Recommended Actions")
    if actions:
        for idx, act in enumerate(actions, start=1):
            lines.append(f"{idx}. {act}")
    else:
        lines.append("1. Review this summary before submitting to the official portal.")
    lines.append("")

    # Section 2: Technical Audit Breakdown
    lines.append("---")
    lines.append("## Technical Summary")
    lines.append(f"- **Packet ID:** `{packet_id}`")
    lines.append(f"- **Check Mode Key:** `{mode}`")
    if as_of:
        lines.append(f"- **Effective Date (as_of):** `{as_of}`")
    lines.append(f"- **Overall Status Code:** `{overall_status}`")
    lines.append(f"- **Validation Findings Count:** {findings_count}")
    if isinstance(status_counts, Mapping) and status_counts:
        breakdown = ", ".join(
            f"{_safe_text(k)}: {int(v)}" for k, v in status_counts.items()
        )
        lines.append(f"- **Findings Breakdown:** {breakdown}")
    lines.append("")

    lines.append("### Uncertain Fields Requiring Verification")
    if uncertain_fields:
        for item in uncertain_fields:
            if isinstance(item, Mapping):
                fname = _safe_text(item.get("field") or "UNKNOWN")
                doc_t = _safe_text(item.get("document_type") or "UNKNOWN")
                rcode = _safe_text(item.get("reason_code") or "EVIDENCE_UNCERTAIN")
                reason = _safe_text(item.get("reason") or "")
                rule_id = _safe_text(item.get("rule_id") or "")
                rule_part = f" [`{rule_id}`]" if rule_id else ""
                lines.append(f"- `{fname}` in `{doc_t}` ({rcode}){rule_part}: {reason}")
            else:
                lines.append(f"- {_safe_text(item)}")
    else:
        lines.append("- None")
    lines.append("")

    lines.append("### Cross-Document Mismatches")
    if mode == "single_document":
        lines.append("- Not applicable in `single_document` mode.")
    elif mismatches:
        for mm in mismatches:
            if isinstance(mm, Mapping):
                rid = _safe_text(mm.get("rule_id") or "")
                fld = _safe_text(mm.get("field") or "")
                st = _safe_text(mm.get("status") or "")
                docs_inv = ", ".join(_safe_text(d) for d in (mm.get("documents_involved") or []))
                msg = _safe_text(mm.get("message") or "")
                lines.append(f"- `[{st}]` `{rid}` (`{fld}`) across [{docs_inv}]: {msg}")
            else:
                lines.append(f"- {_safe_text(mm)}")
    else:
        lines.append("- None")
    lines.append("")

    lines.append("### Human Corrections Applied")
    if corrections:
        for idx, corr in enumerate(corrections, start=1):
            if isinstance(corr, Mapping):
                parts = [
                    f"{_safe_text(k)}={_safe_text(v)}"
                    for k, v in corr.items()
                    if v is not None and v != ""
                ]
                lines.append(f"- Correction {idx}: " + "; ".join(parts))
            else:
                lines.append(f"- Correction {idx}: {_safe_text(corr)}")
    else:
        lines.append("- None")
    lines.append("")

    lines.append("---")
    lines.append(f"**Disclaimer:** {disclaimer}")

    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Perspective Renderers: Applicant, Reviewer, Technical
# ---------------------------------------------------------------------------

_APPLICANT_MODE_LABELS: Dict[str, str] = {
    "single_document": "Single Document Check",
    "grouped_documents": "Document Consistency Check",
    "welfare_scheme": "Scheme Application Preparation Check",
}

_APPLICANT_STATUS_LABELS: Dict[str, str] = {
    "NO_ISSUES_FOUND": "Ready — No Issues Found in Pre-Check",
    "NEEDS_CHECKS": "Needs Your Review Before Submitting",
    "NOT_READY": "Action Needed Before Submitting",
}

_APPLICANT_JARGON_PATTERNS: Tuple[Tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\[?\bRULE-[A-Z0-9_-]+\b\]?"), ""),
    (re.compile(r"\bDOC_ABSENT\b"), "missing document"),
    (re.compile(r"\bDEFECT_CONFIRMED\b"), "confirmed mismatch"),
    (re.compile(r"\bDEFECT_PROBABLE\b"), "possible mismatch"),
    (re.compile(r"\bEVIDENCE_UNCERTAIN\b"), "unclear information"),
    (re.compile(r"\bCONFIRMED_OK\b"), "verified"),
    (re.compile(r"\bWRONG_DOCUMENT_TYPE\b"), "wrong document uploaded"),
    (re.compile(r"\bINSUFFICIENT_DATA\b"), "not enough information"),
    (re.compile(r"\bCANNOT_CONFIRM\b"), "could not be confirmed"),
    (re.compile(r"\bNO_ISSUES_FOUND\b"), "no issues found"),
    (re.compile(r"\bNEEDS_CHECKS\b"), "needs review"),
    (re.compile(r"\bNOT_READY\b"), "action required"),
    (re.compile(r"\bLOW_CONFIDENCE\b"), "low reading clarity"),
    (re.compile(r"\bOCR_EXTRACTED\b"), "read from scan"),
    (re.compile(r"\bOCR\b"), "scan reading"),
    (re.compile(r"\bsingle_document\b"), "single document check"),
    (re.compile(r"\bgrouped_documents\b"), "document consistency check"),
    (re.compile(r"\bwelfare_scheme\b"), "scheme application check"),
)


def _friendly_doc_name(doc_type: str) -> str:
    safe_dt = _safe_text(doc_type).strip()
    if safe_dt in _DOC_LABELS:
        return _DOC_LABELS[safe_dt]
    if not safe_dt:
        return "Document"
    return safe_dt.replace("_", " ").title()


def _friendly_field_name(field_name: str) -> str:
    cleaned = _safe_text(field_name).strip()
    for suffix in ("_UNCERTAIN", "_MISMATCH", "_CONFLICT"):
        if cleaned.upper().endswith(suffix):
            cleaned = cleaned[: -len(suffix)]
    if not cleaned:
        return "Document Detail"
    return cleaned.replace("_", " ").strip().title()


def _plain_language_text(value: Any) -> str:
    """Sanitize PII and strip internal rule/code jargon for applicant-facing prose."""
    text = _safe_text(value)
    if not text:
        return ""
    for code, label in _DOC_LABELS.items():
        text = re.sub(rf"'{re.escape(code)}'", label, text)
        text = re.sub(rf"\b{re.escape(code)}\b", label, text)
    for pattern, replacement in _APPLICANT_JARGON_PATTERNS:
        text = pattern.sub(replacement, text)
    text = re.sub(r"\(\s*\)|\[\s*\]", "", text)
    text = re.sub(r"\s+([.,;:])", r"\1", text)
    text = re.sub(r"\s{2,}", " ", text).strip()
    if text:
        text = text[0].upper() + text[1:]
    return text


def _effective_disclaimer(summary: Mapping[str, Any]) -> str:
    raw = _safe_text(summary.get("disclaimer") or DISCLAIMER).strip()
    if "not an approval probability" not in raw.lower():
        return f"{raw} {DISCLAIMER}".strip()
    return raw


def _sanitize_nested_value(key: str, value: Any) -> Any:
    """Recursively sanitize diagnostics/audit values against PII and path leakage."""
    key_lower = str(key).lower()
    if key_lower in _RAW_OCR_DIAG_KEYS:
        return "[REDACTED EVIDENCE SNIPPET]" if key_lower == "raw_snippet" and value else (
            "[REDACTED RAW OCR]" if value else ""
        )
    if key_lower in _PATH_DIAG_KEYS:
        return "[REDACTED PATH]" if value else ""
    if key_lower == "file_name" and isinstance(value, str):
        return _safe_basename(value)
    if value is None:
        return None
    if isinstance(value, Mapping):
        return {_safe_text(k): _sanitize_nested_value(str(k), v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_sanitize_nested_value(key, item) for item in value]
    if isinstance(value, (bool, int, float)):
        if any(tok in key_lower for tok in ("aadhaar", "account", "phone", "mobile", "income", "salary")):
            return _redact_field_safe(key_lower, value)
        return value
    return _redact_field_safe(key_lower, value)


def _format_kv_pairs(mapping: Mapping[str, Any]) -> str:
    parts: List[str] = []
    for k, v in mapping.items():
        if v is None or v == "":
            continue
        clean_v = _sanitize_nested_value(str(k), v)
        parts.append(f"{_safe_text(k)}={clean_v}")
    return ", ".join(parts)


def render_applicant_report(summary: dict) -> str:
    """Render a plain-language, PII-redacted preparation report for applicants.

    Excludes internal rule IDs, reason codes, and system jargon while clearly
    communicating documents received, missing documents, passed checks, items
    needing correction, human review guidance, next steps, and the explicit
    non-approval-probability disclaimer.
    """
    if not isinstance(summary, Mapping):
        raise TypeError("summary must be a mapping/dict.")

    mode = _safe_text(summary.get("check_mode") or "welfare_scheme")
    mode_label = _APPLICANT_MODE_LABELS.get(mode, "Document Preparation Check")
    scheme_name = _plain_language_text(summary.get("scheme_name") or "Document Preparation Check")
    overall_status = _safe_text(summary.get("overall_status") or "NEEDS_CHECKS")
    status_label = _APPLICANT_STATUS_LABELS.get(overall_status, "Needs Review Before Submitting")
    score = summary.get("readiness_score")
    human_review = bool(summary.get("human_review_required", True))
    disclaimer = _effective_disclaimer(summary)

    docs_received = [_friendly_doc_name(d) for d in (summary.get("documents_received") or [])]
    missing_docs = [_friendly_doc_name(d) for d in (summary.get("missing_expected_documents") or [])]
    status_counts = summary.get("status_counts") or {}
    findings_summary = [
        dict(f) for f in (summary.get("findings_summary") or []) if isinstance(f, Mapping)
    ]
    uncertain_fields = summary.get("uncertain_fields") or []
    mismatches = summary.get("cross_document_mismatches") or []
    corrections = _sanitize_corrections(summary.get("human_corrections_applied"))
    actions = _dedupe_preserve_order(
        _plain_language_text(a) for a in (summary.get("next_recommended_actions") or [])
    )

    passed_items: List[str] = []
    correction_items: List[str] = []
    review_items: List[str] = []
    seen_correction_keys = set()
    seen_review_keys = set()

    for f in findings_summary:
        f_status = str(f.get("status", "")).upper()
        title = _plain_language_text(f.get("rule_name") or f.get("field") or "Document Check")
        msg = _plain_language_text(f.get("message") or "")
        rem = _plain_language_text(f.get("remediation") or "")
        if f_status == Status.PASS.value:
            passed_items.append(f"**{title}:** {msg}" if msg else f"**{title}**")
        elif f_status in (Status.FAIL.value, Status.WARN.value) and not _is_missing_finding(f):
            seen_correction_keys.add(
                (_safe_text(f.get("rule_id") or ""), _safe_text(f.get("field") or "").upper())
            )
            line = f"**{title}:** {msg}" if msg else f"**{title}**"
            if rem and rem.lower() not in ("no action required.", "none"):
                line += f" (Suggested fix: {rem})"
            correction_items.append(line)
        elif f_status in (Status.REVIEW.value, "UNKNOWN") and not _is_missing_finding(f):
            docs_inv = [_friendly_doc_name(d) for d in (f.get("documents_involved") or []) if d]
            doc_str = ", ".join(docs_inv) if docs_inv else "Uploaded Document"
            fld_str = _friendly_field_name(str(f.get("field") or "Detail"))
            seen_review_keys.add((doc_str.lower(), fld_str.lower()))
            review_items.append(f"**{doc_str} ({fld_str}):** {msg or 'Please double-check this detail.'}")

    if not passed_items and isinstance(status_counts, Mapping):
        pass_count = int(status_counts.get(Status.PASS.value, 0) or 0)
        if pass_count > 0:
            passed_items.append(f"{pass_count} document check(s) passed without issues.")

    for mm in mismatches:
        if not isinstance(mm, Mapping):
            continue
        key = (_safe_text(mm.get("rule_id") or ""), _safe_text(mm.get("field") or "").upper())
        if key in seen_correction_keys:
            continue
        fld_str = _friendly_field_name(str(mm.get("field") or "Document Detail"))
        msg = _plain_language_text(mm.get("message") or "")
        rem = _plain_language_text(mm.get("remediation") or "")
        line = f"**{fld_str}:** {msg}" if msg else f"**{fld_str}** needs correction"
        if rem and rem.lower() not in ("no action required.", "none"):
            line += f" (Suggested fix: {rem})"
        correction_items.append(line)

    for unc in uncertain_fields:
        if isinstance(unc, Mapping):
            doc_str = _friendly_doc_name(str(unc.get("document_type") or "Document"))
            fld_str = _friendly_field_name(str(unc.get("field") or "Detail"))
            if (doc_str.lower(), fld_str.lower()) in seen_review_keys:
                continue
            seen_review_keys.add((doc_str.lower(), fld_str.lower()))
            reason = _plain_language_text(
                unc.get("reason") or "This detail was unclear and needs a quick check."
            )
            review_items.append(f"**{doc_str} ({fld_str}):** {reason}")
        else:
            review_items.append(_plain_language_text(unc))

    lines: List[str] = [
        "# Your Document Preparation Summary",
        "",
        f"> **Important Notice:** {disclaimer}",
        "",
        "## Overview",
        f"- **Check Type:** {mode_label}",
        f"- **Scheme / Purpose:** {scheme_name}",
        f"- **Preparation Status:** {status_label}",
    ]
    if score is not None:
        lines.append(
            f"- **Preparation Score:** {score} / 100 *(advisory preparation aid only; not an approval probability)*"
        )
    lines.append(f"- **Human Review Needed:** {'Yes' if human_review else 'No'}")
    lines.append("")

    lines.append("## Documents Received")
    if docs_received:
        for doc in docs_received:
            lines.append(f"- {doc}")
    else:
        lines.append("- None recorded yet.")
    lines.append("")

    lines.append("## Missing Documents")
    if mode in ("single_document", "grouped_documents"):
        lines.append("- Not applicable for this check (no full scheme document checklist required).")
    elif missing_docs:
        for doc in missing_docs:
            lines.append(f"- {doc}")
    else:
        lines.append("- None — all expected documents were received.")
    lines.append("")

    lines.append("## Checks Passed")
    if passed_items:
        for item in _dedupe_preserve_order(passed_items):
            lines.append(f"- {item}")
    else:
        lines.append("- No passed checks recorded yet.")
    lines.append("")

    lines.append("## Needs Correction")
    if correction_items:
        for item in _dedupe_preserve_order(correction_items):
            lines.append(f"- {item}")
    else:
        lines.append("- No corrections needed.")
    lines.append("")

    lines.append("## Human Review")
    if human_review:
        lines.append("- A person should review the items below before you submit your application.")
    else:
        lines.append("- No extra human review is needed based on the documents checked.")
    for item in _dedupe_preserve_order(review_items):
        lines.append(f"- {item}")
    if corrections:
        lines.append(
            f"- {len(corrections)} manual correction(s) recorded; please re-run the check if documents were updated."
        )
    lines.append("")

    lines.append("## Next Steps")
    if actions:
        for idx, act in enumerate(actions, start=1):
            lines.append(f"{idx}. {act}")
    else:
        lines.append("1. Review your documents and proceed to official portal submission when ready.")
    lines.append("")

    lines.append("---")
    lines.append(f"**Disclaimer:** {disclaimer}")
    return "\n".join(lines)


def _merge_corrections_for_reviewer(
    summary: Mapping[str, Any],
    public_audit: Mapping[str, Any],
    corrections: Optional[List[Dict[str, Any]]],
) -> List[Dict[str, Any]]:
    combined: List[Dict[str, Any]] = []
    for source_list in (
        corrections,
        summary.get("human_corrections_applied"),
        public_audit.get("corrections"),
        public_audit.get("human_corrections"),
    ):
        if isinstance(source_list, list):
            combined.extend(_sanitize_corrections(source_list))

    deduped: List[Dict[str, Any]] = []
    seen = set()
    for item in combined:
        key = tuple(sorted((str(k), str(v)) for k, v in item.items()))
        if key not in seen:
            seen.add(key)
            deduped.append(item)
    return deduped


def _pick_first_present(mapping: Mapping[str, Any], keys: Tuple[str, ...]) -> Any:
    for key in keys:
        if key in mapping and mapping[key] is not None and mapping[key] != "":
            return mapping[key]
    return None


def render_reviewer_report(
    summary: dict,
    public_audit: dict,
    corrections: list[dict] | None = None,
) -> str:
    """Render a human-reviewer report with findings, evidence, OCR corrections, uncertainty, and audit history."""
    if not isinstance(summary, Mapping):
        raise TypeError("summary must be a mapping/dict.")
    if hasattr(public_audit, "to_public_dict") and not isinstance(public_audit, Mapping):
        public_audit = public_audit.to_public_dict()
    if not isinstance(public_audit, Mapping):
        raise TypeError("public_audit must be a mapping/dict.")

    mode = _safe_text(summary.get("check_mode") or "welfare_scheme")
    packet_id = _safe_text(summary.get("packet_id") or public_audit.get("packet_id") or "UNKNOWN")
    scheme_name = _safe_text(summary.get("scheme_name") or public_audit.get("scheme_name") or "Document Check")
    as_of = _safe_text(summary.get("as_of") or public_audit.get("as_of") or "")
    overall_status = _safe_text(summary.get("overall_status") or public_audit.get("overall_status") or "NEEDS_CHECKS")
    score = summary.get("readiness_score") if summary.get("readiness_score") is not None else public_audit.get("readiness_score")
    human_review = bool(summary.get("human_review_required", True))
    review_status = _safe_text(
        public_audit.get("review_status")
        or summary.get("review_status")
        or ("HUMAN_REVIEW_REQUIRED" if human_review else "REVIEW_COMPLETE_NO_ISSUES")
    )
    approval_state = _safe_text(
        public_audit.get("approval_state")
        or public_audit.get("scheme_approval_state")
        or summary.get("approval_state")
        or ("HUMAN_REVIEW_REQUIRED" if human_review else "READY_FOR_SUBMISSION")
    )
    disclaimer = _effective_disclaimer(summary)

    raw_findings = [dict(f) for f in (public_audit.get("findings") or []) if isinstance(f, Mapping)]
    if mode in VALID_CHECK_MODES and raw_findings:
        findings, _ = _filter_findings_for_mode(raw_findings, mode)
    else:
        findings = raw_findings
    if not findings and isinstance(summary.get("findings_summary"), list):
        findings = [dict(f) for f in summary["findings_summary"] if isinstance(f, Mapping)]

    uncertain_fields = _extract_uncertain_fields(public_audit, findings)
    if not uncertain_fields and isinstance(summary.get("uncertain_fields"), list):
        uncertain_fields = [dict(u) for u in summary["uncertain_fields"] if isinstance(u, Mapping)]

    merged_corrections = _merge_corrections_for_reviewer(summary, public_audit, corrections)

    lines: List[str] = [
        "# DocuReady Reviewer & Audit Report",
        "",
        f"> **Advisory Notice:** {disclaimer}",
        "",
        "## Review Status",
        f"- **Packet ID:** `{packet_id}`",
        f"- **Scheme:** {scheme_name}",
        f"- **Check Mode:** `{mode}`",
        f"- **Review Status:** `{review_status}`",
        f"- **Approval State:** `{approval_state}`",
        f"- **Overall Readiness Status:** `{overall_status}`",
        f"- **Human Review Required:** {'Yes' if human_review else 'No'}",
    ]
    if score is not None:
        lines.append(f"- **Readiness Score:** {score} / 100")
    if as_of:
        lines.append(f"- **Effective Date (as_of):** `{as_of}`")
    lines.append("")

    # Findings & Evidence References
    lines.append("## Findings & Evidence References")
    if findings:
        for idx, f in enumerate(findings, start=1):
            rid = _safe_text(f.get("rule_id") or "UNKNOWN")
            rname = _safe_text(f.get("rule_name") or rid)
            st = _safe_text(f.get("status") or "REVIEW")
            sev = _safe_text(f.get("severity") or "")
            fld = _safe_text(f.get("field") or "")
            rcode = _safe_text(f.get("reason_code") or "")
            mgrade = _safe_text(f.get("match_grade") or "")
            docs_inv = ", ".join(_safe_text(d) for d in (f.get("documents_involved") or []) if d)
            msg = _safe_text(f.get("message") or "")
            rem = _safe_text(f.get("remediation") or "")
            stat_ref = _safe_text(f.get("statutory_reference") or f.get("rule_reference") or "")

            header = f"### {idx}. [{st}] `{rid}` — {rname}"
            if sev:
                header += f" (`{sev}`)"
            lines.append(header)
            if fld or rcode or mgrade:
                meta = [f"**Field:** `{fld or 'N/A'}`", f"**Reason Code:** `{rcode or 'N/A'}`"]
                if mgrade:
                    meta.append(f"**Match Grade:** `{mgrade}`")
                lines.append("- " + " | ".join(meta))
            if docs_inv:
                lines.append(f"- **Documents Involved:** {docs_inv}")
            if stat_ref:
                lines.append(f"- **Rule Reference:** {stat_ref}")
            if msg:
                lines.append(f"- **Finding:** {msg}")
            if rem:
                lines.append(f"- **Remediation:** {rem}")

            ev_list = f.get("evidence") or []
            if ev_list:
                lines.append("- **Evidence References:**")
                for ev in ev_list:
                    if not isinstance(ev, Mapping):
                        lines.append(f"  - {_safe_text(ev)}")
                        continue
                    ev_doc = _safe_text(ev.get("document_type") or "UNKNOWN")
                    ev_file = _safe_basename(ev.get("file_name")) or "N/A"
                    ev_page = ev.get("page_number", 1)
                    ev_field = _safe_text(ev.get("extracted_field") or "N/A")
                    ev_method = _safe_text(ev.get("extraction_method") or "N/A")
                    ev_conf = ev.get("ocr_confidence", ev.get("confidence"))
                    conf_str = f"{float(ev_conf):.2f}" if isinstance(ev_conf, (int, float)) else "N/A"
                    bbox = ev.get("bounding_box")
                    bbox_str = f" | bbox={bbox}" if bbox else ""
                    snippet_marker = " | snippet=[REDACTED EVIDENCE SNIPPET]" if ev.get("raw_snippet") else ""
                    lines.append(
                        f"  - `{ev_doc}` | file=`{ev_file}` | page={ev_page} | "
                        f"field=`{ev_field}` | method=`{ev_method}` | confidence={conf_str}"
                        f"{bbox_str}{snippet_marker}"
                    )
            else:
                lines.append("- **Evidence References:** None attached")
            lines.append("")
    else:
        lines.append("- No findings recorded.")
        lines.append("")

    # Original OCR vs Corrected Values
    lines.append("## Original OCR vs Corrected Values")
    if merged_corrections:
        for idx, corr in enumerate(merged_corrections, start=1):
            doc_t = _safe_text(corr.get("doc_type") or corr.get("document_type") or "DOCUMENT")
            fld = _safe_text(corr.get("field_name") or corr.get("field") or "UNKNOWN")
            orig_val = _pick_first_present(
                corr,
                ("original_ocr_value", "original_value", "ocr_value", "raw_value", "old_value", "previous_value"),
            )
            new_val = _pick_first_present(
                corr,
                ("corrected_value", "new_value", "updated_value", "value"),
            )
            orig_disp = orig_val if orig_val is not None else "[UNAVAILABLE]"
            new_disp = new_val if new_val is not None else "[UNAVAILABLE]"
            extras: List[str] = []
            if corr.get("source"):
                extras.append(f"source={_safe_text(corr['source'])}")
            if corr.get("timestamp"):
                extras.append(f"timestamp={_safe_text(corr['timestamp'])}")
            if "is_uncertain_before" in corr:
                extras.append(f"uncertain_before={bool(corr['is_uncertain_before'])}")
            reason = corr.get("reason") or corr.get("note")
            if reason:
                extras.append(f"reason={_safe_text(reason)}")
            extra_str = f" ({'; '.join(extras)})" if extras else ""
            lines.append(
                f"- Correction {idx} [`{doc_t}` / `{fld}`]: "
                f"Original OCR: `{orig_disp}` -> Corrected: `{new_disp}`{extra_str}"
            )
    else:
        lines.append("- None recorded.")
    lines.append("")

    # Uncertainty
    lines.append("## Uncertainty & Verification Queue")
    if uncertain_fields:
        for item in uncertain_fields:
            fname = _safe_text(item.get("field") or "UNKNOWN")
            doc_t = _safe_text(item.get("document_type") or "UNKNOWN")
            rcode = _safe_text(item.get("reason_code") or "EVIDENCE_UNCERTAIN")
            reason = _safe_text(item.get("reason") or "")
            rid = _safe_text(item.get("rule_id") or "")
            rule_part = f" [`{rid}`]" if rid else ""
            lines.append(f"- `{doc_t}` / `{fname}` ({rcode}){rule_part}: {reason}")
    else:
        lines.append("- None.")
    lines.append("")

    # Rule References
    lines.append("## Rule References")
    scheme_ref = _safe_text(
        public_audit.get("scheme_rule_reference")
        or summary.get("scheme_rule_reference")
        or ""
    )
    rule_ver = _safe_text(
        public_audit.get("rule_version")
        or public_audit.get("scheme_rule_version")
        or summary.get("rule_version")
        or "unspecified"
    )
    lines.append(f"- **Scheme Rule Reference:** {scheme_ref or 'See per-finding citations below'}")
    lines.append(f"- **Rule Version:** `{rule_ver}`")
    rule_citations = _dedupe_preserve_order(
        f"`{_safe_text(f.get('rule_id') or 'RULE')}`: "
        f"{_safe_text(f.get('statutory_reference') or f.get('rule_reference') or f.get('rule_name') or 'N/A')}"
        for f in findings
    )
    if rule_citations:
        for cite in rule_citations:
            lines.append(f"- {cite}")
    lines.append("")

    # Audit History
    lines.append("## Audit History")
    history_entries = (
        public_audit.get("audit_history")
        or public_audit.get("history")
        or public_audit.get("runs")
        or summary.get("audit_history")
        or []
    )
    replacement_events = (
        public_audit.get("replacement_events")
        or public_audit.get("replacement_history")
        or []
    )
    comparison = public_audit.get("comparison") or public_audit.get("run_comparison")

    if isinstance(history_entries, list) and history_entries:
        for run in history_entries:
            if not isinstance(run, Mapping):
                lines.append(f"- {_safe_text(run)}")
                continue
            run_id = _safe_text(run.get("run_id") or "UNKNOWN")
            run_status = _safe_text(run.get("status") or "ACTIVE")
            run_overall = _safe_text(run.get("overall_status") or "")
            run_score = run.get("readiness_score")
            created_at = _safe_text(run.get("created_at") or run.get("timestamp") or "")
            parent_id = _safe_text(run.get("parent_run_id") or "")
            meta_parts = [f"status=`{run_status}`"]
            if run_overall:
                meta_parts.append(f"overall=`{run_overall}`")
            if run_score is not None:
                meta_parts.append(f"score={run_score}")
            if parent_id:
                meta_parts.append(f"parent=`{parent_id}`")
            if created_at:
                meta_parts.append(f"at={created_at}")
            lines.append(f"- Run `{run_id}`: " + ", ".join(meta_parts))
            rep = run.get("replacement_event")
            if isinstance(rep, Mapping):
                slot = _safe_text(rep.get("slot") or "DOCUMENT")
                old_fn = _safe_basename(rep.get("old_file_name")) or "N/A"
                new_fn = _safe_basename(rep.get("new_file_name")) or "N/A"
                rep_reason = _safe_text(rep.get("reason") or "")
                lines.append(
                    f"  - Replacement on `{slot}`: `{old_fn}` -> `{new_fn}`"
                    + (f" ({rep_reason})" if rep_reason else "")
                )
    else:
        ts = _safe_text(public_audit.get("timestamp") or "")
        current_meta = f"Packet `{packet_id}` | Status `{overall_status}`"
        if ts:
            current_meta += f" | Timestamp `{ts}`"
        lines.append(f"- Current Snapshot: {current_meta}")
        lines.append("- No prior audit history runs recorded.")

    if isinstance(replacement_events, list) and replacement_events:
        for rep in replacement_events:
            if isinstance(rep, Mapping):
                slot = _safe_text(rep.get("slot") or "DOCUMENT")
                old_fn = _safe_basename(rep.get("old_file_name")) or "N/A"
                new_fn = _safe_basename(rep.get("new_file_name")) or "N/A"
                rep_reason = _safe_text(rep.get("reason") or "")
                lines.append(
                    f"- Replacement Event [`{slot}`]: `{old_fn}` -> `{new_fn}`"
                    + (f" ({rep_reason})" if rep_reason else "")
                )

    if isinstance(comparison, Mapping) and comparison:
        lines.append(
            f"- Run Comparison: `{_safe_text(comparison.get('previous_run_id') or '')}` -> "
            f"`{_safe_text(comparison.get('current_run_id') or '')}` | "
            f"score_delta={comparison.get('score_delta', 0)} | "
            f"status={_safe_text(comparison.get('previous_status') or '')} -> "
            f"{_safe_text(comparison.get('current_status') or '')}"
        )

    lines.append("")
    lines.append("---")
    lines.append(f"**Disclaimer:** {disclaimer}")
    return "\n".join(lines)


def render_technical_report(
    summary: dict,
    diagnostics: dict | None = None,
) -> str:
    """Render a technical diagnostics report with processing, extraction quality, counts, errors/warnings, and versions."""
    if not isinstance(summary, Mapping):
        raise TypeError("summary must be a mapping/dict.")
    if diagnostics is not None and not isinstance(diagnostics, Mapping):
        raise TypeError("diagnostics must be a mapping/dict or None.")

    diag = diagnostics or {}
    mode = _safe_text(summary.get("check_mode") or "welfare_scheme")
    packet_id = _safe_text(summary.get("packet_id") or "UNKNOWN")
    scheme_name = _safe_text(summary.get("scheme_name") or "Document Check")
    as_of = _safe_text(summary.get("as_of") or "")
    overall_status = _safe_text(summary.get("overall_status") or "NEEDS_CHECKS")
    score = summary.get("readiness_score")
    human_review = bool(summary.get("human_review_required", True))
    docs_received = [_safe_text(d) for d in (summary.get("documents_received") or [])]
    missing_docs = [_safe_text(d) for d in (summary.get("missing_expected_documents") or [])]
    uncertain_fields = summary.get("uncertain_fields") or []
    mismatches = summary.get("cross_document_mismatches") or []
    corrections = _sanitize_corrections(summary.get("human_corrections_applied"))
    findings_summary = [
        dict(f) for f in (summary.get("findings_summary") or []) if isinstance(f, Mapping)
    ]
    status_counts = summary.get("status_counts") or diag.get("validation_counts") or diag.get("summary_counts") or {}
    findings_count = int(summary.get("validation_findings_count", len(findings_summary)))
    disclaimer = _effective_disclaimer(summary)

    lines: List[str] = [
        "# DocuReady Technical Diagnostics & Validation Report",
        "",
        f"> **Advisory Notice:** {disclaimer}",
        "",
        "## Processing Details",
        f"- **Packet ID:** `{packet_id}`",
        f"- **Check Mode:** `{mode}`",
        f"- **Scheme:** {scheme_name}",
        f"- **Overall Status:** `{overall_status}`",
        f"- **Human Review Required:** {'Yes' if human_review else 'No'}",
    ]
    if score is not None:
        lines.append(f"- **Readiness Score:** `{score} / 100`")
    if as_of:
        lines.append(f"- **Effective Date (as_of):** `{as_of}`")

    proc = diag.get("processing") if isinstance(diag.get("processing"), Mapping) else {}
    exec_ms = (
        diag.get("execution_time_ms")
        or diag.get("processing_time_ms")
        or diag.get("duration_ms")
        or diag.get("latency_ms")
        or proc.get("execution_time_ms")
        or proc.get("processing_time_ms")
    )
    if exec_ms is not None:
        lines.append(f"- **Execution Time (ms):** `{exec_ms}`")

    timestamp = diag.get("timestamp") or proc.get("timestamp") or diag.get("completed_at")
    if timestamp:
        lines.append(f"- **Timestamp:** `{_safe_text(timestamp)}`")

    docs_processed = diag.get("documents_processed") or diag.get("document_count") or proc.get("documents_processed")
    lines.append(
        f"- **Documents Processed:** {docs_processed if docs_processed is not None else len(docs_received)}"
    )
    pages_processed = diag.get("pages_processed") or proc.get("pages_processed")
    if pages_processed is not None:
        lines.append(f"- **Pages Processed:** {pages_processed}")

    for key in ("ocr_backend", "ocr_engine", "pdf_backend", "intake_mode"):
        val = diag.get(key) or proc.get(key)
        if val:
            lines.append(f"- **{key}:** `{_safe_text(val)}`")

    stages = diag.get("stages") or diag.get("processing_stages") or proc.get("stages")
    if isinstance(stages, Mapping) and stages:
        lines.append(f"- **Pipeline Stages:** {_format_kv_pairs(stages)}")
    elif isinstance(stages, list) and stages:
        stage_strs = [
            _format_kv_pairs(s) if isinstance(s, Mapping) else _safe_text(s)
            for s in stages
        ]
        lines.append(f"- **Pipeline Stages:** {'; '.join(stage_strs)}")

    if isinstance(proc, Mapping) and proc:
        extra_proc = {
            k: v
            for k, v in proc.items()
            if k not in {
                "execution_time_ms",
                "processing_time_ms",
                "timestamp",
                "documents_processed",
                "pages_processed",
                "ocr_backend",
                "ocr_engine",
                "pdf_backend",
                "intake_mode",
                "stages",
            }
        }
        if extra_proc:
            lines.append(f"- **Additional Processing Metrics:** {_format_kv_pairs(extra_proc)}")
    lines.append("")

    # Extraction Quality
    lines.append("## Extraction Quality")
    ext_quality = diag.get("extraction_quality") or diag.get("ocr_quality")
    doc_quality = diag.get("documents") or diag.get("per_document") or diag.get("document_quality")
    wrote_ext_detail = False

    if isinstance(ext_quality, Mapping) and ext_quality:
        lines.append(f"- **Aggregate Metrics:** {_format_kv_pairs(ext_quality)}")
        wrote_ext_detail = True
    elif ext_quality is not None:
        lines.append(f"- **Aggregate Quality:** {_sanitize_nested_value('extraction_quality', ext_quality)}")
        wrote_ext_detail = True

    if isinstance(doc_quality, Mapping) and doc_quality:
        for doc_k, doc_v in doc_quality.items():
            safe_doc_k = _safe_text(doc_k)
            if isinstance(doc_v, Mapping):
                lines.append(f"- `{safe_doc_k}`: {_format_kv_pairs(doc_v)}")
            else:
                lines.append(f"- `{safe_doc_k}`: {_sanitize_nested_value(safe_doc_k, doc_v)}")
        wrote_ext_detail = True
    elif isinstance(doc_quality, list) and doc_quality:
        for doc_v in doc_quality:
            if isinstance(doc_v, Mapping):
                lines.append(f"- {_format_kv_pairs(doc_v)}")
            else:
                lines.append(f"- {_safe_text(doc_v)}")
        wrote_ext_detail = True

    lines.append(f"- **Uncertain Fields Count:** {len(uncertain_fields)}")
    if not wrote_ext_detail:
        lines.append("- Detailed per-document OCR telemetry not provided in diagnostics.")
    lines.append("")

    # Validation Counts
    lines.append("## Validation Counts")
    lines.append(f"- **Total Findings:** {findings_count}")
    if isinstance(status_counts, Mapping) and status_counts:
        for k, v in status_counts.items():
            lines.append(f"- **Status `{_safe_text(k)}`:** {int(v)}")
    lines.append(f"- **Documents Received:** {len(docs_received)}")
    lines.append(f"- **Missing Expected Documents:** {len(missing_docs)}")
    lines.append(f"- **Cross-Document Mismatches:** {len(mismatches)}")
    lines.append(f"- **Human Corrections Applied:** {len(corrections)}")
    lines.append("")

    # Errors & Warnings
    lines.append("## Errors & Warnings")
    diag_errors: List[str] = []
    for err_key in ("errors", "ingestion_errors"):
        items = diag.get(err_key)
        if isinstance(items, list):
            for item in items:
                msg = _format_kv_pairs(item) if isinstance(item, Mapping) else _safe_text(item)
                if msg:
                    diag_errors.append(f"[ERROR] {msg}")

    diag_warnings: List[str] = []
    for warn_key in ("warnings", "ocr_warnings", "slot_collisions", "skipped_files"):
        items = diag.get(warn_key)
        if isinstance(items, list):
            for item in items:
                msg = _format_kv_pairs(item) if isinstance(item, Mapping) else _safe_text(item)
                if msg:
                    diag_warnings.append(f"[WARNING] {msg}")

    finding_alerts: List[str] = []
    for f in findings_summary:
        st = str(f.get("status", "")).upper()
        if st in (Status.FAIL.value, Status.MISSING.value, Status.WARN.value, Status.REVIEW.value, "UNKNOWN"):
            rid = _safe_text(f.get("rule_id") or "")
            sev = _safe_text(f.get("severity") or "")
            fld = _safe_text(f.get("field") or "")
            msg = _safe_text(f.get("message") or "")
            finding_alerts.append(f"[{st}] `{rid}` ({sev}) `{fld}`: {msg}")

    all_alerts = _dedupe_preserve_order([*diag_errors, *diag_warnings, *finding_alerts])
    if all_alerts:
        for alert in all_alerts:
            lines.append(f"- {alert}")
    else:
        lines.append("- None")
    lines.append("")

    # Version Metadata
    lines.append("## Version Metadata")
    versions_map = (
        diag.get("version_metadata")
        or diag.get("versions")
        or {}
    )
    app_ver = _safe_text(
        (versions_map.get("docuready_version") if isinstance(versions_map, Mapping) else None)
        or (versions_map.get("app_version") if isinstance(versions_map, Mapping) else None)
        or diag.get("docuready_version")
        or diag.get("app_version")
        or DOCUREADY_VERSION
    )
    lines.append(f"- **DocuReady Version:** `{app_ver}`")
    lines.append(f"- **Python Version:** `{platform.python_version()}`")

    if isinstance(versions_map, Mapping):
        for k, v in versions_map.items():
            if k in ("docuready_version", "app_version") or v is None or v == "":
                continue
            lines.append(f"- **{_safe_text(k)}:** `{_safe_text(v)}`")

    for vkey in (
        "rule_version",
        "scheme_rule_version",
        "schema_version",
        "pack_version",
        "ocr_engine_version",
        "tesseract_version",
        "pymupdf_version",
    ):
        val = diag.get(vkey)
        if val is not None and val != "" and not (
            isinstance(versions_map, Mapping) and vkey in versions_map
        ):
            lines.append(f"- **{vkey}:** `{_safe_text(val)}`")
    lines.append("")

    lines.append("---")
    lines.append(f"**Disclaimer:** {disclaimer}")
    return "\n".join(lines)
