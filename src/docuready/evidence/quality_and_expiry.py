"""Document Scan Quality Assessment and Statutory Expiry Tracking.

Provides deterministic, non-mutating diagnostics for:
1. Document scan/extraction quality (`assess_document_quality`)
2. Certificate issue-date validity and expiry tracking (`track_document_expiry`)
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Dict, List, Optional

from docuready.domain.enums import EvidenceState, normalize_evidence_state
from docuready.domain.models import ExtractedDocument
from docuready.normalize.normalizer import parse_and_normalize_date

_GRADE_RANK: Dict[str, int] = {
    "UNREADABLE": 0,
    "POOR": 1,
    "FAIR": 2,
    "GOOD": 3,
}

_UNREADABLE_THRESHOLD = 0.45
_POOR_THRESHOLD = 0.60
_FAIR_THRESHOLD = 0.80
_DEFAULT_EXPIRING_SOON_DAYS = 30


def _worse_grade(current: str, candidate: str) -> str:
    return candidate if _GRADE_RANK[candidate] < _GRADE_RANK[current] else current


def _doc_type_label(doc: ExtractedDocument) -> str:
    return doc.doc_type.value if hasattr(doc.doc_type, "value") else str(doc.doc_type)


def _add_calendar_years(start: date, years: int) -> date:
    """Return exact calendar anniversary date, clamping Feb 29 -> Feb 28 in non-leap years."""
    try:
        return start.replace(year=start.year + years)
    except ValueError:
        return start.replace(year=start.year + years, day=28)


def assess_document_quality(doc: ExtractedDocument) -> Dict[str, Any]:
    """Evaluate document legibility, OCR confidence, and field uncertainty without mutating doc."""
    document_type = _doc_type_label(doc)
    status_norm = (doc.status or "").strip().upper()
    mean_conf = doc.mean_ocr_confidence
    guidance: List[str] = []
    uncertain_fields: List[Dict[str, Optional[str]]] = []

    grade = "GOOD"

    if status_norm != "VALID":
        grade = "UNREADABLE"
        if status_norm == "MISSING":
            guidance.append("Document file is missing; upload the required document.")
        elif status_norm == "CORRUPTED":
            guidance.append("Document file appears corrupted or invalid; re-export or upload a valid PDF or image.")
        elif status_norm == "UNREADABLE":
            guidance.append("Document is unreadable; upload a clear, unencrypted scan or native PDF.")
        else:
            guidance.append(f"Document status is '{doc.status}'; upload a readable copy.")

    if doc.page_count <= 0:
        grade = _worse_grade(grade, "UNREADABLE")
        guidance.append("Document has no readable pages (page_count <= 0); upload a complete document.")

    if doc.status_reason:
        guidance.append(f"Status note: {doc.status_reason}")
        if grade == "GOOD":
            grade = "FAIR"

    if mean_conf is not None:
        if mean_conf < _UNREADABLE_THRESHOLD:
            grade = _worse_grade(grade, "UNREADABLE")
            guidance.append(
                f"Mean OCR confidence ({mean_conf:.2f}) is critically low (< {_UNREADABLE_THRESHOLD:.2f}); "
                "re-scan at 300 DPI with even lighting."
            )
        elif mean_conf < _POOR_THRESHOLD:
            grade = _worse_grade(grade, "POOR")
            guidance.append(
                f"Mean OCR confidence ({mean_conf:.2f}) is low (< {_POOR_THRESHOLD:.2f}); "
                "upload a sharper scan to avoid extraction errors."
            )
        elif mean_conf < _FAIR_THRESHOLD:
            grade = _worse_grade(grade, "FAIR")
            guidance.append(
                f"Mean OCR confidence ({mean_conf:.2f}) is moderate; review extracted fields carefully."
            )

    fields = doc.fields or {}
    for field_key, field in fields.items():
        if getattr(field, "is_uncertain", False):
            fname = field.field_name or field_key
            reason = getattr(field, "uncertainty_reason", None)
            uncertain_fields.append(
                {
                    "field_name": fname,
                    "uncertainty_reason": reason,
                }
            )
            if reason:
                guidance.append(f"Verify '{fname}' manually: {reason}.")
            else:
                guidance.append(f"Verify '{fname}' manually: extracted value is uncertain.")

    if uncertain_fields:
        if len(uncertain_fields) >= 3 or (len(fields) >= 2 and len(uncertain_fields) == len(fields)):
            grade = _worse_grade(grade, "POOR")
        else:
            grade = _worse_grade(grade, "FAIR")

    return {
        "document_type": document_type,
        "quality_grade": grade,
        "mean_ocr_confidence": mean_conf,
        "uncertain_fields": uncertain_fields,
        "guidance": guidance,
    }


def track_document_expiry(
    doc: ExtractedDocument,
    as_of: date,
    validity_years: int = 3,
    expiring_soon_days: int = _DEFAULT_EXPIRING_SOON_DAYS,
) -> Dict[str, Any]:
    """Track certificate validity and exact calendar expiry from doc's issue_date as of `as_of`."""
    if validity_years < 0:
        raise ValueError("validity_years must be non-negative")

    effective_as_of = as_of.date() if isinstance(as_of, datetime) else as_of
    document_type = _doc_type_label(doc)
    status_norm = (doc.status or "").strip().upper()
    fields = doc.fields or {}
    issue_field = fields.get("issue_date")

    if issue_field is None:
        if status_norm in ("UNREADABLE", "CORRUPTED"):
            return {
                "document_type": document_type,
                "issue_date": None,
                "expiry_date": None,
                "days_remaining": None,
                "expiry_status": "UNCERTAIN",
                "reason": f"Document is {status_norm.lower()}; issue_date could not be extracted.",
            }
        return {
            "document_type": document_type,
            "issue_date": None,
            "expiry_date": None,
            "days_remaining": None,
            "expiry_status": "NOT_PRESENT",
            "reason": "No issue_date field present on document.",
        }

    raw_val = issue_field.raw_value
    if (raw_val is None or not str(raw_val).strip()) and issue_field.normalized_value is not None:
        raw_val = issue_field.normalized_value

    parsed_issue, parse_status, is_ambiguous = parse_and_normalize_date(raw_val)

    if parse_status == "EMPTY":
        return {
            "document_type": document_type,
            "issue_date": None,
            "expiry_date": None,
            "days_remaining": None,
            "expiry_status": "NOT_PRESENT",
            "reason": "issue_date field is empty.",
        }

    if parsed_issue is None or parse_status != "VALID":
        return {
            "document_type": document_type,
            "issue_date": None,
            "expiry_date": None,
            "days_remaining": None,
            "expiry_status": "UNCERTAIN",
            "reason": f"issue_date '{issue_field.raw_value}' could not be parsed ({parse_status}).",
        }

    if is_ambiguous:
        return {
            "document_type": document_type,
            "issue_date": None,
            "expiry_date": None,
            "days_remaining": None,
            "expiry_status": "UNCERTAIN",
            "reason": f"issue_date '{issue_field.raw_value}' is ambiguous (DD/MM vs MM/DD).",
        }

    if getattr(issue_field, "is_uncertain", False) or (
        normalize_evidence_state(getattr(issue_field, "evidence_state", None)) == EvidenceState.UNCERTAIN
    ):
        return {
            "document_type": document_type,
            "issue_date": None,
            "expiry_date": None,
            "days_remaining": None,
            "expiry_status": "UNCERTAIN",
            "reason": getattr(issue_field, "uncertainty_reason", None)
            or "issue_date extraction is marked uncertain.",
        }

    if parsed_issue > effective_as_of:
        return {
            "document_type": document_type,
            "issue_date": parsed_issue.isoformat(),
            "expiry_date": None,
            "days_remaining": None,
            "expiry_status": "FUTURE_DATE_INVALID",
            "reason": (
                f"Issue date {parsed_issue.isoformat()} is in the future "
                f"relative to {effective_as_of.isoformat()}."
            ),
        }

    expiry_dt = _add_calendar_years(parsed_issue, validity_years)
    days_remaining = (expiry_dt - effective_as_of).days

    if days_remaining < 0:
        expiry_status = "EXPIRED"
        reason = (
            f"Document expired on {expiry_dt.isoformat()} "
            f"({abs(days_remaining)} day(s) past expiry)."
        )
    elif days_remaining <= expiring_soon_days:
        expiry_status = "EXPIRING_SOON"
        reason = (
            f"Document expires on {expiry_dt.isoformat()} "
            f"({days_remaining} day(s) remaining)."
        )
    else:
        expiry_status = "VALID"
        reason = (
            f"Document is valid until {expiry_dt.isoformat()} "
            f"({days_remaining} day(s) remaining)."
        )

    return {
        "document_type": document_type,
        "issue_date": parsed_issue.isoformat(),
        "expiry_date": expiry_dt.isoformat(),
        "days_remaining": days_remaining,
        "expiry_status": expiry_status,
        "reason": reason,
    }
