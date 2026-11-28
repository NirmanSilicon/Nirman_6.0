"""Product differentiators: Application Readiness Score, Expiry Tracker, and Document Comparison."""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from datetime import date, datetime
from typing import Any, Literal, Mapping, Sequence

ReadinessBand = Literal["READY_FOR_REVIEW", "NEEDS_ATTENTION", "INCOMPLETE"]
ExpiryStatus = Literal["VALID", "EXPIRING_SOON", "EXPIRED", "UNCERTAIN"]

READINESS_DISCLAIMER = (
    "This score reflects document packet completeness and extraction quality for "
    "human review only. It is NOT an official approval probability or legal "
    "eligibility determination."
)

_DEFAULT_WEIGHTS: dict[str, float] = {
    "document_completeness": 0.35,
    "ocr_quality": 0.20,
    "rule_pass_rate": 0.25,
    "cross_doc_consistency": 0.20,
}

_MONTH_NAMES: dict[str, int] = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}


@dataclass(frozen=True)
class ReadinessScore:
    """Deterministic packet readiness score for human review."""

    score: int
    band: ReadinessBand
    components: dict[str, float]
    disclaimer: str = READINESS_DISCLAIMER

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class ExpiryStatusResult:
    """Deterministic expiry and validity status for a document or field."""

    status: ExpiryStatus
    expiry_date: str | None
    as_of: str
    days_remaining: int | None
    reason: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class FieldChange:
    """Represents a single field value change between two document versions."""

    field: str
    old_value: Any
    new_value: Any

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class DocumentComparisonResult:
    """Structured diff between two versions of a document."""

    added: dict[str, Any]
    removed: dict[str, Any]
    changed: dict[str, FieldChange]
    unchanged: dict[str, Any]
    has_changes: bool
    summary: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "added": dict(self.added),
            "removed": dict(self.removed),
            "changed": {k: v.to_dict() for k, v in self.changed.items()},
            "unchanged": dict(self.unchanged),
            "has_changes": self.has_changes,
            "summary": self.summary,
        }


def _compute_completeness(
    required_documents: Sequence[str] | int,
    present_documents: Sequence[str] | int,
) -> tuple[float, bool]:
    if isinstance(required_documents, int) and isinstance(present_documents, int):
        has_any = present_documents > 0
        if required_documents <= 0:
            return (100.0 if has_any else 0.0), has_any
        pct = min(max(present_documents, 0), required_documents) / required_documents * 100.0
        return round(pct, 2), has_any

    req_list = (
        [str(d).strip().upper() for d in required_documents if str(d).strip()]
        if not isinstance(required_documents, int)
        else []
    )
    pres_list = (
        [str(d).strip().upper() for d in present_documents if str(d).strip()]
        if not isinstance(present_documents, int)
        else []
    )

    if isinstance(required_documents, int):
        has_any = len(pres_list) > 0
        if required_documents <= 0:
            return (100.0 if has_any else 0.0), has_any
        pct = min(len(set(pres_list)), required_documents) / required_documents * 100.0
        return round(pct, 2), has_any

    if isinstance(present_documents, int):
        has_any = present_documents > 0
        if not req_list:
            return (100.0 if has_any else 0.0), has_any
        pct = min(max(present_documents, 0), len(set(req_list))) / len(set(req_list)) * 100.0
        return round(pct, 2), has_any

    req_set = set(req_list)
    pres_set = set(pres_list)
    has_any = len(pres_set) > 0
    if not req_set:
        return (100.0 if has_any else 0.0), has_any
    pct = len(req_set & pres_set) / len(req_set) * 100.0
    return round(pct, 2), has_any


def _score_status_item(item: Mapping[str, Any] | str) -> float:
    raw = item.get("status", "") if isinstance(item, Mapping) else str(item)
    status = str(raw).strip().upper()
    if status in {"PASS", "VERIFIED", "EXACT_MATCH", "EXACT"}:
        return 1.0
    if status in {"WARN", "MANUAL_REVIEW", "REVIEW", "PROVISIONAL", "POSSIBLE_MATCH", "SOFT_MATCH"}:
        return 0.5
    return 0.0


def compute_application_readiness(
    required_documents: Sequence[str] | int = (),
    present_documents: Sequence[str] | int = (),
    ocr_confidences: Sequence[float] = (),
    rule_results: Sequence[Mapping[str, Any] | str] = (),
    cross_doc_checks: Sequence[Mapping[str, Any] | str] = (),
    weights: Mapping[str, float] | None = None,
) -> ReadinessScore:
    """Compute a deterministic Application Readiness Score for human review.

    Never represents an official approval probability.
    """
    completeness, has_any_docs = _compute_completeness(required_documents, present_documents)

    if ocr_confidences:
        normalized_confs = [
            max(0.0, min(1.0, (float(c) / 100.0) if float(c) > 1.0 else float(c)))
            for c in ocr_confidences
        ]
        ocr_quality = round((sum(normalized_confs) / len(normalized_confs)) * 100.0, 2)
    else:
        ocr_quality = 100.0 if has_any_docs else 0.0

    if rule_results:
        rule_scores = [_score_status_item(r) for r in rule_results]
        rule_pass_rate = round((sum(rule_scores) / len(rule_scores)) * 100.0, 2)
    else:
        rule_pass_rate = 100.0 if has_any_docs else 0.0

    if cross_doc_checks:
        cross_scores = [_score_status_item(c) for c in cross_doc_checks]
        cross_doc_consistency = round((sum(cross_scores) / len(cross_scores)) * 100.0, 2)
    else:
        cross_doc_consistency = 100.0 if has_any_docs else 0.0

    components = {
        "document_completeness": completeness,
        "ocr_quality": ocr_quality,
        "rule_pass_rate": rule_pass_rate,
        "cross_doc_consistency": cross_doc_consistency,
    }

    active_weights = dict(_DEFAULT_WEIGHTS)
    if weights:
        for key in _DEFAULT_WEIGHTS:
            if key in weights:
                active_weights[key] = max(0.0, float(weights[key]))
    total_weight = sum(active_weights.values()) or 1.0

    weighted_sum = sum(components[k] * (active_weights[k] / total_weight) for k in _DEFAULT_WEIGHTS)
    score = max(0, min(100, int(round(weighted_sum))))

    if not has_any_docs or completeness < 60.0 or score < 50:
        band: ReadinessBand = "INCOMPLETE"
    elif score >= 80 and completeness >= 80.0 and cross_doc_consistency >= 60.0:
        band = "READY_FOR_REVIEW"
    else:
        band = "NEEDS_ATTENTION"

    return ReadinessScore(
        score=score,
        band=band,
        components=components,
        disclaimer=READINESS_DISCLAIMER,
    )


def _parse_date_strict(value: str | date | datetime | None) -> tuple[date | None, str | None]:
    """Parse unambiguous dates; fail closed (None) on ambiguous or invalid inputs."""
    if value is None:
        return None, "No expiry or validity date provided."
    if isinstance(value, datetime):
        return value.date(), None
    if isinstance(value, date):
        return value, None

    text = str(value).strip()
    if not text:
        return None, "Empty expiry date string."

    # 1. ISO YYYY-MM-DD or YYYY/MM/DD (can appear inside a longer snippet)
    iso_match = re.search(r"\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b", text)
    if iso_match:
        y, m, d = int(iso_match.group(1)), int(iso_match.group(2)), int(iso_match.group(3))
        try:
            return date(y, m, d), None
        except ValueError:
            return None, f"Invalid calendar date in '{text}'."

    # 2. Named month: "15 Mar 2026" or "Mar 15, 2026"
    dmy_name = re.search(r"\b(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})\b", text)
    if dmy_name:
        d, m_str, y = int(dmy_name.group(1)), dmy_name.group(2).lower(), int(dmy_name.group(3))
        m = _MONTH_NAMES.get(m_str)
        if m is not None:
            try:
                return date(y, m, d), None
            except ValueError:
                return None, f"Invalid calendar date in '{text}'."

    mdy_name = re.search(r"\b([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})\b", text)
    if mdy_name:
        m_str, d, y = mdy_name.group(1).lower(), int(mdy_name.group(2)), int(mdy_name.group(3))
        m = _MONTH_NAMES.get(m_str)
        if m is not None:
            try:
                return date(y, m, d), None
            except ValueError:
                return None, f"Invalid calendar date in '{text}'."

    # 3. Numeric DD/MM/YYYY or MM/DD/YYYY (only accept if unambiguous)
    slash_match = re.search(r"\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b", text)
    if slash_match:
        first, second, y = int(slash_match.group(1)), int(slash_match.group(2)), int(slash_match.group(3))
        if first > 12 and 1 <= second <= 12:
            try:
                return date(y, second, first), None
            except ValueError:
                return None, f"Invalid calendar date in '{text}'."
        if second > 12 and 1 <= first <= 12:
            try:
                return date(y, first, second), None
            except ValueError:
                return None, f"Invalid calendar date in '{text}'."
        if first == second and 1 <= first <= 12:
            try:
                return date(y, first, second), None
            except ValueError:
                return None, f"Invalid calendar date in '{text}'."
        return None, f"Ambiguous numeric date '{text}' (cannot distinguish DD/MM vs MM/DD)."

    return None, f"Unable to reliably interpret date '{text}'."


def extract_expiry_status(
    expiry_date: str | date | datetime | None,
    as_of: str | date | datetime | None = None,
    soon_threshold_days: int = 30,
) -> ExpiryStatusResult:
    """Check visible expiry/validity date against `as_of` date.

    Returns VALID, EXPIRING_SOON, EXPIRED, or UNCERTAIN when dates cannot be
    reliably interpreted.
    """
    ref_date, ref_err = _parse_date_strict(as_of if as_of is not None else date.today())
    if ref_date is None:
        return ExpiryStatusResult(
            status="UNCERTAIN",
            expiry_date=None,
            as_of=str(as_of or ""),
            days_remaining=None,
            reason=f"Reference as_of date could not be interpreted: {ref_err}",
        )

    parsed_expiry, exp_err = _parse_date_strict(expiry_date)
    if parsed_expiry is None:
        return ExpiryStatusResult(
            status="UNCERTAIN",
            expiry_date=None,
            as_of=ref_date.isoformat(),
            days_remaining=None,
            reason=exp_err or "Expiry date could not be interpreted.",
        )

    days_remaining = (parsed_expiry - ref_date).days
    if days_remaining < 0:
        status: ExpiryStatus = "EXPIRED"
        reason = f"Document expired {abs(days_remaining)} day(s) before {ref_date.isoformat()}."
    elif days_remaining <= max(0, soon_threshold_days):
        status = "EXPIRING_SOON"
        reason = f"Document expires in {days_remaining} day(s) on {parsed_expiry.isoformat()}."
    else:
        status = "VALID"
        reason = f"Document is valid for {days_remaining} day(s) until {parsed_expiry.isoformat()}."

    return ExpiryStatusResult(
        status=status,
        expiry_date=parsed_expiry.isoformat(),
        as_of=ref_date.isoformat(),
        days_remaining=days_remaining,
        reason=reason,
    )


def _extract_field_map(doc: Mapping[str, Any]) -> dict[str, Any]:
    fields = doc.get("fields")
    if isinstance(fields, Mapping):
        return dict(fields)
    if isinstance(fields, list):
        mapped: dict[str, Any] = {}
        for item in fields:
            if isinstance(item, Mapping) and "field" in item:
                key = str(item["field"])
                val = item.get("value", item.get("raw_snippet", item.get("evidence_state")))
                mapped[key] = val
        return mapped
    return dict(doc)


def compare_document_versions(
    doc_a: Mapping[str, Any],
    doc_b: Mapping[str, Any],
) -> DocumentComparisonResult:
    """Compare two versions of a document and highlight added, removed, and changed fields."""
    fields_a = _extract_field_map(doc_a)
    fields_b = _extract_field_map(doc_b)

    keys_a = set(fields_a.keys())
    keys_b = set(fields_b.keys())

    added = {k: fields_b[k] for k in sorted(keys_b - keys_a)}
    removed = {k: fields_a[k] for k in sorted(keys_a - keys_b)}
    changed: dict[str, FieldChange] = {}
    unchanged: dict[str, Any] = {}

    for k in sorted(keys_a & keys_b):
        val_a = fields_a[k]
        val_b = fields_b[k]
        if val_a != val_b:
            changed[k] = FieldChange(field=k, old_value=val_a, new_value=val_b)
        else:
            unchanged[k] = val_a

    has_changes = bool(added or removed or changed)
    summary = (
        f"{len(changed)} changed, {len(added)} added, {len(removed)} removed, "
        f"{len(unchanged)} unchanged."
    )

    return DocumentComparisonResult(
        added=added,
        removed=removed,
        changed=changed,
        unchanged=unchanged,
        has_changes=has_changes,
        summary=summary,
    )


__all__ = [
    "READINESS_DISCLAIMER",
    "ReadinessBand",
    "ExpiryStatus",
    "ReadinessScore",
    "ExpiryStatusResult",
    "FieldChange",
    "DocumentComparisonResult",
    "compute_application_readiness",
    "extract_expiry_status",
    "compare_document_versions",
]
