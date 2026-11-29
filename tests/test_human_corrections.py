"""Comprehensive tests for human OCR correction records and immutable audit store."""

from __future__ import annotations

import json
from dataclasses import FrozenInstanceError
from datetime import datetime, timezone

import pytest

from docuready.domain.models import DocumentType, ExtractedDocument, ExtractedField
import docuready.ingest  # noqa: F401 - avoid pre-existing evidence->normalizer->ingest circular import when run standalone
from docuready.evidence.human_corrections import (
    HumanCorrectionRecord,
    HumanCorrectionStore,
)


def test_record_preserves_original_ocr_and_never_mutates_extracted_field():
    """Recording a human correction keeps original OCR separate and untouched."""
    ocr_field = ExtractedField(
        field_name="annual_income",
        raw_value="18000",
        normalized_value=18000.0,
        confidence=0.88,
        is_uncertain=False,
    )
    doc = ExtractedDocument(
        doc_type=DocumentType.INCOME_CERT,
        file_path="income_cert.pdf",
        fields={"annual_income": ocr_field},
    )

    store = HumanCorrectionStore()
    rec = store.record_correction(
        packet_id="PKT-001",
        doc_type=DocumentType.INCOME_CERT,
        field_name="annual_income",
        original_ocr_value=ocr_field.raw_value,
        corrected_value="180000",
        reason="OCR dropped trailing zero on scanned income certificate",
    )

    assert isinstance(rec, HumanCorrectionRecord)
    assert rec.correction_id.startswith("corr-")
    assert rec.packet_id == "PKT-001"
    assert rec.doc_type == "INCOME_CERT"
    assert rec.field_name == "annual_income"
    assert rec.original_ocr_value == "18000"
    assert rec.corrected_value == "180000"
    assert rec.source == "human_reviewer"
    assert rec.is_uncertain_before is False

    # Original ExtractedField must never be overwritten
    assert doc.fields["annual_income"].raw_value == "18000"
    assert doc.fields["annual_income"].normalized_value == 18000.0

    # Effective value resolves to human override while returning original OCR
    effective, is_corrected, original = store.get_effective_value(
        "PKT-001", "INCOME_CERT", "annual_income", doc.fields["annual_income"].raw_value
    )
    assert effective == "180000"
    assert is_corrected is True
    assert original == "18000"

    # Uncorrected field falls back cleanly to original OCR
    uncorr_val, uncorr_flag, uncorr_orig = store.get_effective_value(
        "PKT-001", DocumentType.INCOME_CERT, "certificate_no", "OD/2025/1001"
    )
    assert uncorr_val == "OD/2025/1001"
    assert uncorr_flag is False
    assert uncorr_orig == "OD/2025/1001"


def test_audit_trail_immutability_and_multiple_revisions():
    """Audit records are frozen, append-only, timestamped in UTC, and isolated from callers."""
    store = HumanCorrectionStore()
    r1 = store.record_correction(
        packet_id="PKT-002",
        doc_type="MARKSHEET",
        field_name="dob",
        original_ocr_value="14/06/2003",
        corrected_value="14/05/2003",
        reason="Digit 5 misread as 6",
        source="district_verifier",
    )
    r2 = store.record_correction(
        packet_id="PKT-002",
        doc_type=DocumentType.MARKSHEET,
        field_name="dob",
        original_ocr_value="14/06/2003",
        corrected_value="15/05/2003",
        reason="Updated after physical board certificate check",
        source="senior_reviewer",
    )

    # Timestamp must be valid ISO 8601 UTC
    for rec in (r1, r2):
        parsed_ts = datetime.fromisoformat(rec.timestamp)
        assert parsed_ts.tzinfo == timezone.utc

    assert r1.correction_id != r2.correction_id

    # Individual records are immutable
    with pytest.raises(FrozenInstanceError):
        r1.corrected_value = "01/01/2000"  # type: ignore[misc]

    # Mutating returned trail copy must not affect internal store state
    trail = store.get_corrections("PKT-002")
    assert len(trail) == 2
    assert trail[0] == r1
    assert trail[1] == r2
    trail.clear()

    persisted = store.get_corrections("PKT-002")
    assert len(persisted) == 2
    assert persisted[0].corrected_value == "14/05/2003"
    assert persisted[1].corrected_value == "15/05/2003"

    # Latest correction wins in get_effective_value; original OCR stays preserved
    val, is_corrected, orig = store.get_effective_value("PKT-002", "MARKSHEET", "dob", "14/06/2003")
    assert val == "15/05/2003"
    assert is_corrected is True
    assert orig == "14/06/2003"

    # Fallback to stored original OCR when caller passes None
    val_none, is_corr_none, orig_none = store.get_effective_value("PKT-002", "MARKSHEET", "dob", None)
    assert val_none == "15/05/2003"
    assert is_corr_none is True
    assert orig_none == "14/06/2003"


def test_uncertain_field_review_tracking():
    """Uncertain OCR fields record is_uncertain_before=True and resolve cleanly after review."""
    uncertain_field = ExtractedField(
        field_name="applicant_name",
        raw_value="RAKESH SHARMA",
        normalized_value="RAKESH SHARMA",
        confidence=0.46,
        is_uncertain=True,
        uncertainty_reason="Low OCR confidence (46.0%)",
    )
    store = HumanCorrectionStore()

    rec = store.record_correction(
        packet_id="PKT-UNC",
        doc_type=DocumentType.CASTE_CERT,
        field_name=uncertain_field.field_name,
        original_ocr_value=uncertain_field.raw_value,
        corrected_value="RAMESH NAYAK",
        reason="Verified blurry scan against original caste certificate",
        is_uncertain_before=uncertain_field.is_uncertain,
    )

    assert rec.is_uncertain_before is True
    assert rec.original_ocr_value == "RAKESH SHARMA"
    assert rec.corrected_value == "RAMESH NAYAK"
    assert rec.to_dict(redacted=True)["is_uncertain_before"] is True

    # Source ExtractedField remains marked uncertain in raw extraction layer
    assert uncertain_field.is_uncertain is True
    assert uncertain_field.raw_value == "RAKESH SHARMA"

    val, is_corrected, orig = store.get_effective_value(
        "PKT-UNC", DocumentType.CASTE_CERT, "applicant_name", uncertain_field.raw_value
    )
    assert val == "RAMESH NAYAK"
    assert is_corrected is True
    assert orig == "RAKESH SHARMA"


def test_pii_safe_redacted_export_and_unredacted_mode():
    """to_dict() and export_corrections() mask PII via redact_text_pii when redacted=True."""
    store = HumanCorrectionStore()
    r_aadhaar = store.record_correction(
        packet_id="PKT-PII",
        doc_type=DocumentType.AADHAAR,
        field_name="aadhaar_number",
        original_ocr_value="2345 6789 0128",
        corrected_value="2345 6789 0123",
        reason="Corrected Aadhaar 2345 6789 0128 for 'Smruti Nayak' phone +91 98765 43210",
        source="operator 9876543210",
        is_uncertain_before=True,
    )
    r_pan_inc = store.record_correction(
        packet_id="PKT-PII",
        doc_type=DocumentType.INCOME_CERT,
        field_name="annual_income",
        original_ocr_value="Rs. 1,80,000",
        corrected_value="Rs. 1,50,000",
        reason="PAN ABCDE1234F and IFSC SBIN0001234 verified; income corrected from Rs. 1,80,000",
    )

    # Default to_dict() is redacted=True
    d_default = r_aadhaar.to_dict()
    d_redacted = r_aadhaar.to_dict(redacted=True)
    assert d_default == d_redacted

    serialized = json.dumps(store.export_corrections("PKT-PII", redacted=True))
    for canary in (
        "2345 6789 0128",
        "2345 6789 0123",
        "98765 43210",
        "9876543210",
        "Smruti Nayak",
        "ABCDE1234F",
        "SBIN0001234",
        "1,80,000",
        "1,50,000",
    ):
        assert canary not in serialized, f"PII canary leaked in redacted export: {canary}"

    assert d_redacted["original_ocr_value"] == "XXXX-XXXX-0128"
    assert d_redacted["corrected_value"] == "XXXX-XXXX-0123"
    assert "••••••••10" in d_redacted["reason"]
    assert "'[REDACTED]'" in d_redacted["reason"]
    assert d_redacted["source"] == "operator ••••••••10"
    assert d_redacted["packet_id"] == "PKT-PII"
    assert d_redacted["doc_type"] == "AADHAAR"
    assert d_redacted["is_uncertain_before"] is True

    d_pan = r_pan_inc.to_dict(redacted=True)
    assert d_pan["original_ocr_value"] == "₹[REDACTED]"
    assert d_pan["corrected_value"] == "₹[REDACTED]"
    assert "[REDACTED PAN]" in d_pan["reason"]
    assert "[REDACTED IFSC]" in d_pan["reason"]

    # Explicit redacted=False preserves full unmasked values
    d_raw = r_aadhaar.to_dict(redacted=False)
    assert d_raw["original_ocr_value"] == "2345 6789 0128"
    assert d_raw["corrected_value"] == "2345 6789 0123"
    assert "Smruti Nayak" in d_raw["reason"]


def test_clear_packet_and_clear_all():
    """clear_packet and clear_all isolate and purge per-packet correction state."""
    store = HumanCorrectionStore()
    store.record_correction("PKT-A", "INCOME_CERT", "annual_income", "10000", "100000", "fix")
    store.record_correction("PKT-B", "MARKSHEET", "percentage", "65", "75", "fix")

    assert len(store.get_corrections("PKT-A")) == 1
    assert len(store.get_corrections("PKT-B")) == 1

    store.clear_packet("PKT-A")
    assert store.get_corrections("PKT-A") == []
    val_a, corr_a, orig_a = store.get_effective_value("PKT-A", "INCOME_CERT", "annual_income", "10000")
    assert (val_a, corr_a, orig_a) == ("10000", False, "10000")

    # PKT-B remains intact; clearing an unknown packet is a safe no-op
    store.clear_packet("PKT-DOES-NOT-EXIST")
    assert len(store.get_corrections("PKT-B")) == 1

    cleared_count = store.clear_all()
    assert cleared_count == 1
    assert store.get_corrections("PKT-B") == []
    assert store.clear_all() == 0
