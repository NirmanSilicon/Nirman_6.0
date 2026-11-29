"""Human-in-the-loop OCR correction records and immutable per-packet store.

Preserves original OCR values separately from human-verified overrides,
tracks uncertainty status prior to review, maintains an append-only
per-packet audit trail, and supports PII-safe redacted export.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple, Union

from docuready.domain.models import DocumentType
from docuready.report.redact import redact_text_pii


def _normalize_doc_type(doc_type: Union[str, DocumentType]) -> str:
    return doc_type.value if hasattr(doc_type, "value") else str(doc_type)


def _redact_if_text(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, str):
        return redact_text_pii(value)
    return value


@dataclass(frozen=True)
class HumanCorrectionRecord:
    """Immutable audit record of a single human OCR field correction."""

    correction_id: str
    packet_id: str
    doc_type: str
    field_name: str
    original_ocr_value: Any
    corrected_value: Any
    source: str
    timestamp: str
    reason: str
    is_uncertain_before: bool = False

    def __post_init__(self) -> None:
        if hasattr(self.doc_type, "value"):
            object.__setattr__(self, "doc_type", self.doc_type.value)

    def to_dict(self, redacted: bool = True) -> Dict[str, Any]:
        """Serialize correction record to a dict, redacting PII by default."""
        return {
            "correction_id": self.correction_id,
            "packet_id": self.packet_id,
            "doc_type": self.doc_type,
            "field_name": self.field_name,
            "original_ocr_value": (
                _redact_if_text(self.original_ocr_value)
                if redacted
                else self.original_ocr_value
            ),
            "corrected_value": (
                _redact_if_text(self.corrected_value)
                if redacted
                else self.corrected_value
            ),
            "source": _redact_if_text(self.source) if redacted else self.source,
            "timestamp": self.timestamp,
            "reason": _redact_if_text(self.reason) if redacted else self.reason,
            "is_uncertain_before": self.is_uncertain_before,
        }


class HumanCorrectionStore:
    """Session-scoped store of immutable per-packet human OCR corrections."""

    def __init__(self) -> None:
        self._corrections_by_packet: Dict[str, List[HumanCorrectionRecord]] = {}

    def record_correction(
        self,
        packet_id: str,
        doc_type: Union[str, DocumentType],
        field_name: str,
        original_ocr_value: Any,
        corrected_value: Any,
        reason: str = "",
        source: str = "human_reviewer",
        is_uncertain_before: bool = False,
    ) -> HumanCorrectionRecord:
        """Append an immutable correction record without overwriting original OCR."""
        trail = self._corrections_by_packet.setdefault(packet_id, [])
        record = HumanCorrectionRecord(
            correction_id=f"corr-{len(trail) + 1}-{uuid.uuid4().hex[:8]}",
            packet_id=packet_id,
            doc_type=_normalize_doc_type(doc_type),
            field_name=field_name,
            original_ocr_value=original_ocr_value,
            corrected_value=corrected_value,
            source=source,
            timestamp=datetime.now(timezone.utc).isoformat(),
            reason=reason,
            is_uncertain_before=bool(is_uncertain_before),
        )
        trail.append(record)
        return record

    def get_corrections(self, packet_id: str) -> List[HumanCorrectionRecord]:
        """Return a shallow copy of the immutable per-packet correction trail."""
        return list(self._corrections_by_packet.get(packet_id, ()))

    def get_effective_value(
        self,
        packet_id: str,
        doc_type: Union[str, DocumentType],
        field_name: str,
        original_ocr_value: Any = None,
    ) -> Tuple[Any, bool, Any]:
        """Resolve (effective_value, is_human_corrected, original_ocr_value) for a field."""
        doc_key = _normalize_doc_type(doc_type)
        matching = [
            rec
            for rec in self._corrections_by_packet.get(packet_id, ())
            if rec.doc_type == doc_key and rec.field_name == field_name
        ]
        if not matching:
            return (original_ocr_value, False, original_ocr_value)

        preserved_original = (
            original_ocr_value
            if original_ocr_value is not None
            else matching[0].original_ocr_value
        )
        return (matching[-1].corrected_value, True, preserved_original)

    def export_corrections(
        self, packet_id: str, redacted: bool = True
    ) -> List[Dict[str, Any]]:
        """Export per-packet correction records as dictionaries (redacted by default)."""
        return [rec.to_dict(redacted=redacted) for rec in self.get_corrections(packet_id)]

    def clear_packet(self, packet_id: str) -> None:
        """Remove all correction records for a single packet."""
        self._corrections_by_packet.pop(packet_id, None)

    def clear_all(self) -> int:
        """Clear all packets from the store and return the number of cleared packets."""
        count = len(self._corrections_by_packet)
        self._corrections_by_packet.clear()
        return count
