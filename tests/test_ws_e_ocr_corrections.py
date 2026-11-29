"""Tests for Workstream E: Human-assisted OCR correction store & audit trail."""

from __future__ import annotations

import pytest

import docuready.ingest  # noqa: F401 - avoid pre-existing circular import via docuready.evidence.__init__
from docuready.evidence.ocr_corrections import (
    HUMAN_CORRECTION_SOURCE,
    OcrCorrectionRecord,
    OcrCorrectionStore,
)


def test_record_correction_preserves_original_ocr_and_metadata() -> None:
    store = OcrCorrectionStore()
    rec = store.record_correction(
        document_id="doc-aadhaar-01",
        field_name="applicant_name",
        page_number=1,
        original_ocr_value="RAMESH KUMR",
        corrected_value="RAMESH KUMAR",
        reason="Missing vowel due to faint ink on scan",
        corrected_by="reviewer_alice",
        original_ocr_confidence=0.61,
        region=(100.0, 220.0, 340.0, 250.0),
    )

    assert isinstance(rec, OcrCorrectionRecord)
    assert rec.source == "HUMAN_CORRECTION"
    assert rec.source == HUMAN_CORRECTION_SOURCE
    assert rec.original_ocr_value == "RAMESH KUMR"
    assert rec.corrected_value == "RAMESH KUMAR"
    assert rec.document_id == "doc-aadhaar-01"
    assert rec.field_name == "applicant_name"
    assert rec.page_number == 1
    assert rec.corrected_by == "reviewer_alice"
    assert rec.reason == "Missing vowel due to faint ink on scan"
    assert rec.corrected_at
    assert rec.original_ocr_confidence == pytest.approx(0.61)
    assert rec.region == (100.0, 220.0, 340.0, 250.0)


def test_never_pretend_manual_correction_was_produced_by_ocr() -> None:
    with pytest.raises(ValueError, match="HUMAN_CORRECTION"):
        OcrCorrectionRecord(
            correction_id="corr_bad",
            document_id="doc-1",
            field_name="dob",
            page_number=1,
            original_ocr_value="01/01/2000",
            corrected_value="01/02/2000",
            reason="Typo in OCR",
            corrected_by="reviewer_bob",
            corrected_at="2026-11-28T23:44:12Z",
            source="OCR",
        )


def test_append_only_audit_trail_and_filters() -> None:
    store = OcrCorrectionStore()
    r1 = store.record_correction(
        document_id="doc-1",
        field_name="income_amount",
        page_number=1,
        original_ocr_value="450000",
        corrected_value="150000",
        reason="Digit 1 misread as 4",
        corrected_by="clerk_1",
    )
    r2 = store.record_correction(
        document_id="doc-1",
        field_name="income_amount",
        page_number=1,
        original_ocr_value="450000",
        corrected_value="150,000",
        reason="Normalized formatting to match certificate",
        corrected_by="clerk_2",
    )
    r3 = store.record_correction(
        document_id="doc-2",
        field_name="dob",
        page_number=2,
        original_ocr_value="12/08/2004",
        corrected_value="12/03/2004",
        reason="Smudged 3 read as 8",
        corrected_by="clerk_1",
    )

    history = store.get_history()
    assert len(history) == 3
    assert history == [r1, r2, r3]

    # Mutating returned list does not mutate internal audit trail
    history.pop()
    assert len(store.get_history()) == 3

    # Filtered history
    assert store.get_history(document_id="doc-1") == [r1, r2]
    assert store.get_history(field_name="dob") == [r3]
    assert store.get_latest("doc-1", "income_amount", page_number=1) == r2

    # Original OCR value remains intact in resolved view
    resolved = store.resolve_value(
        document_id="doc-1",
        field_name="income_amount",
        ocr_value="450000",
        page_number=1,
    )
    assert resolved["effective_value"] == "150,000"
    assert resolved["original_ocr_value"] == "450000"
    assert resolved["is_human_corrected"] is True
    assert resolved["source"] == "HUMAN_CORRECTION"


def test_resolve_value_without_correction_reports_ocr_source() -> None:
    store = OcrCorrectionStore()
    resolved = store.resolve_value(
        document_id="doc-9",
        field_name="certificate_no",
        ocr_value="CERT-991",
        page_number=1,
    )
    assert resolved["effective_value"] == "CERT-991"
    assert resolved["original_ocr_value"] == "CERT-991"
    assert resolved["is_human_corrected"] is False
    assert resolved["source"] == "OCR"
    assert resolved["latest_correction"] is None


def test_clear_empties_session_store() -> None:
    store = OcrCorrectionStore()
    store.record_correction(
        document_id="doc-1",
        field_name="name",
        page_number=1,
        original_ocr_value="A",
        corrected_value="B",
        reason="Test cleanup",
    )
    assert len(store) == 1
    store.clear()
    assert len(store) == 0
    assert store.get_history() == []
    assert store.get_latest("doc-1", "name") is None


@pytest.mark.parametrize(
    "kwargs",
    [
        {"document_id": "", "field_name": "f", "reason": "r", "corrected_by": "u"},
        {"document_id": "d", "field_name": " ", "reason": "r", "corrected_by": "u"},
        {"document_id": "d", "field_name": "f", "reason": "", "corrected_by": "u"},
        {"document_id": "d", "field_name": "f", "reason": "r", "corrected_by": ""},
    ],
)
def test_validation_rejects_empty_required_metadata(kwargs: dict[str, str]) -> None:
    store = OcrCorrectionStore()
    with pytest.raises(ValueError):
        store.record_correction(
            original_ocr_value="old",
            corrected_value="new",
            **kwargs,
        )
