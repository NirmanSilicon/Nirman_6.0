"""Explainable application readiness summary and Markdown renderer.

Builds privacy-redacted preparation reports from public audit dictionaries
across `single_document`, `grouped_documents`, and `welfare_scheme` modes.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any, Dict, Iterable, List, Optional, Tuple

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
    }
)


def _safe_text(value: Any) -> str:
    """Convert any value to string and route through redact_text_pii."""
    if value is None:
        return ""
    return redact_text_pii(str(value))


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
                    clean_entry[safe_k] = _safe_text(redact_field_value(target_field, v))
                else:
                    clean_entry[safe_k] = v
            elif isinstance(v, list):
                clean_entry[safe_k] = [_safe_text(item) for item in v]
            elif k in _VALUE_CORRECTION_KEYS:
                masked = redact_field_value(target_field, v)
                clean_entry[safe_k] = _safe_text(masked)
            elif k in _STRUCTURAL_CORRECTION_KEYS:
                clean_entry[safe_k] = _safe_text(v)
            else:
                # Apply field-aware masking if key itself looks like PII, then redact_text_pii
                masked = redact_field_value(str(k), v)
                clean_entry[safe_k] = _safe_text(masked)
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
