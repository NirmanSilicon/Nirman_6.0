"""Human-assisted OCR correction store with append-only audit trail.

Preserves original OCR values separately from human-provided corrections and
never represents a manual correction as OCR-generated output.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple


HUMAN_CORRECTION_SOURCE = "HUMAN_CORRECTION"


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass(frozen=True)
class OcrCorrectionRecord:
    """Immutable audit record of a single human-assisted OCR correction."""

    correction_id: str
    document_id: str
    field_name: str
    page_number: Optional[int]
    original_ocr_value: str
    corrected_value: str
    reason: str
    corrected_by: str
    corrected_at: str
    source: str = HUMAN_CORRECTION_SOURCE
    original_ocr_confidence: Optional[float] = None
    region: Optional[Tuple[float, float, float, float]] = None

    def __post_init__(self) -> None:
        if self.source != HUMAN_CORRECTION_SOURCE:
            raise ValueError(
                f"OcrCorrectionRecord.source must be '{HUMAN_CORRECTION_SOURCE}', "
                f"got '{self.source}'. Manual corrections must never be marked as OCR."
            )
        if not self.document_id or not self.document_id.strip():
            raise ValueError("document_id must be a non-empty string.")
        if not self.field_name or not self.field_name.strip():
            raise ValueError("field_name must be a non-empty string.")
        if not self.corrected_by or not self.corrected_by.strip():
            raise ValueError("corrected_by must be a non-empty string.")
        if not self.reason or not self.reason.strip():
            raise ValueError("reason must be a non-empty string.")

    def to_dict(self) -> Dict[str, Any]:
        return {
            "correction_id": self.correction_id,
            "document_id": self.document_id,
            "field_name": self.field_name,
            "page_number": self.page_number,
            "original_ocr_value": self.original_ocr_value,
            "corrected_value": self.corrected_value,
            "reason": self.reason,
            "corrected_by": self.corrected_by,
            "corrected_at": self.corrected_at,
            "source": self.source,
            "original_ocr_confidence": self.original_ocr_confidence,
            "region": list(self.region) if self.region is not None else None,
        }


class OcrCorrectionStore:
    """Session-scoped append-only store for human-assisted OCR corrections.

    Original OCR values are preserved intact in every record and are never
    overwritten or disguised as OCR output.
    """

    def __init__(self) -> None:
        self._history: List[OcrCorrectionRecord] = []

    def record_correction(
        self,
        *,
        document_id: str,
        field_name: str,
        original_ocr_value: str,
        corrected_value: str,
        reason: str,
        corrected_by: str = "human_reviewer",
        page_number: Optional[int] = None,
        original_ocr_confidence: Optional[float] = None,
        region: Optional[Tuple[float, float, float, float]] = None,
        corrected_at: Optional[str] = None,
    ) -> OcrCorrectionRecord:
        """Append a new human OCR correction record to the audit trail."""
        record = OcrCorrectionRecord(
            correction_id=f"corr_{uuid.uuid4().hex[:12]}",
            document_id=document_id,
            field_name=field_name,
            page_number=page_number,
            original_ocr_value=original_ocr_value,
            corrected_value=corrected_value,
            reason=reason.strip(),
            corrected_by=corrected_by.strip(),
            corrected_at=corrected_at or _utc_now_iso(),
            source=HUMAN_CORRECTION_SOURCE,
            original_ocr_confidence=original_ocr_confidence,
            region=tuple(region) if region is not None else None,
        )
        self._history.append(record)
        return record

    def get_history(
        self,
        *,
        document_id: Optional[str] = None,
        field_name: Optional[str] = None,
    ) -> List[OcrCorrectionRecord]:
        """Return a copy of the append-only audit trail, optionally filtered."""
        records = self._history
        if document_id is not None:
            records = [r for r in records if r.document_id == document_id]
        if field_name is not None:
            records = [r for r in records if r.field_name == field_name]
        return list(records)

    def get_latest(
        self,
        document_id: str,
        field_name: str,
        page_number: Optional[int] = None,
    ) -> Optional[OcrCorrectionRecord]:
        """Return the most recent correction for a document/field (and optional page)."""
        for record in reversed(self._history):
            if record.document_id != document_id or record.field_name != field_name:
                continue
            if page_number is not None and record.page_number != page_number:
                continue
            return record
        return None

    def resolve_value(
        self,
        *,
        document_id: str,
        field_name: str,
        ocr_value: str,
        page_number: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Resolve effective field value while preserving original OCR provenance."""
        latest = self.get_latest(document_id, field_name, page_number=page_number)
        if latest is None:
            return {
                "effective_value": ocr_value,
                "original_ocr_value": ocr_value,
                "is_human_corrected": False,
                "source": "OCR",
                "latest_correction": None,
            }
        return {
            "effective_value": latest.corrected_value,
            "original_ocr_value": latest.original_ocr_value,
            "is_human_corrected": True,
            "source": HUMAN_CORRECTION_SOURCE,
            "latest_correction": latest.to_dict(),
        }

    def clear(self) -> None:
        """Clear all session-scoped correction records."""
        self._history.clear()

    def __len__(self) -> int:
        return len(self._history)
