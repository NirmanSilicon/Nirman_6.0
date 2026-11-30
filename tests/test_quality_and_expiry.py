"""Unit tests for document quality assessment and expiry tracking."""

from datetime import date
import pytest

from docuready.domain.enums import EvidenceState, ExtractionMethod
from docuready.domain.models import DocumentType, ExtractedDocument, ExtractedField
# Pre-load extractor before evidence/__init__ triggers calibrator -> normalizer -> ingest cycle.
import docuready.ingest.extractor  # noqa: F401
from docuready.evidence.quality_and_expiry import (
    assess_document_quality,
    track_document_expiry,
)


def _make_doc(
    doc_type: DocumentType = DocumentType.INCOME_CERT,
    status: str = "VALID",
    status_reason: str | None = None,
    mean_ocr_confidence: float | None = 0.92,
    page_count: int = 1,
    extraction_method: str = ExtractionMethod.LOCAL_OCR.value,
    fields: dict[str, ExtractedField] | None = None,
) -> ExtractedDocument:
    return ExtractedDocument(
        doc_type=doc_type,
        file_path="sample.pdf",
        status=status,
        status_reason=status_reason,
        mean_ocr_confidence=mean_ocr_confidence,
        page_count=page_count,
        extraction_method=extraction_method,
        fields=fields or {},
    )


def _date_field(
    raw_value: str,
    is_uncertain: bool = False,
    uncertainty_reason: str | None = None,
    evidence_state: EvidenceState = EvidenceState.VERIFIED_TEXT,
) -> ExtractedField:
    return ExtractedField(
        field_name="issue_date",
        raw_value=raw_value,
        is_uncertain=is_uncertain,
        uncertainty_reason=uncertainty_reason,
        evidence_state=evidence_state,
    )


class TestAssessDocumentQuality:
    def test_good_ocr_document(self):
        doc = _make_doc(
            doc_type=DocumentType.INCOME_CERT,
            status="VALID",
            mean_ocr_confidence=0.92,
            page_count=1,
            fields={
                "applicant_name": ExtractedField(field_name="applicant_name", raw_value="Asha Devi"),
            },
        )
        before_dump = doc.model_dump()
        res = assess_document_quality(doc)

        assert res["document_type"] == "INCOME_CERT"
        assert res["quality_grade"] == "GOOD"
        assert res["mean_ocr_confidence"] == 0.92
        assert res["uncertain_fields"] == []
        assert res["guidance"] == []
        assert doc.model_dump() == before_dump

    def test_native_vector_does_not_invent_confidence_or_mutate(self):
        doc = _make_doc(
            doc_type=DocumentType.CASTE_CERT,
            status="VALID",
            mean_ocr_confidence=None,
            extraction_method=ExtractionMethod.NATIVE_VECTOR.value,
            page_count=2,
        )
        res = assess_document_quality(doc)

        assert res["quality_grade"] == "GOOD"
        assert res["mean_ocr_confidence"] is None
        assert doc.mean_ocr_confidence is None

    def test_fair_quality_moderate_confidence_and_uncertain_field(self):
        doc = _make_doc(
            mean_ocr_confidence=0.72,
            status_reason="Slight skew on page 1",
            fields={
                "issue_date": _date_field(
                    "05/06/2024",
                    is_uncertain=True,
                    uncertainty_reason="Date format ambiguity (DD/MM vs MM/DD)",
                ),
                "applicant_name": ExtractedField(field_name="applicant_name", raw_value="Asha Devi"),
            },
        )
        res = assess_document_quality(doc)

        assert res["quality_grade"] == "FAIR"
        assert res["mean_ocr_confidence"] == 0.72
        assert res["uncertain_fields"] == [
            {
                "field_name": "issue_date",
                "uncertainty_reason": "Date format ambiguity (DD/MM vs MM/DD)",
            }
        ]
        assert any("Slight skew on page 1" in g for g in res["guidance"])
        assert any("issue_date" in g for g in res["guidance"])

    def test_poor_quality_low_ocr_confidence(self):
        doc = _make_doc(mean_ocr_confidence=0.52)
        res = assess_document_quality(doc)

        assert res["quality_grade"] == "POOR"
        assert res["mean_ocr_confidence"] == 0.52
        assert any("0.52" in g for g in res["guidance"])

    def test_poor_quality_when_all_multiple_fields_uncertain(self):
        doc = _make_doc(
            mean_ocr_confidence=0.88,
            fields={
                "applicant_name": ExtractedField(
                    field_name="applicant_name",
                    raw_value="Ash?",
                    is_uncertain=True,
                    uncertainty_reason="Low token confidence",
                ),
                "annual_income": ExtractedField(
                    field_name="annual_income",
                    raw_value="80000",
                    is_uncertain=True,
                    uncertainty_reason="Label distant",
                ),
            },
        )
        res = assess_document_quality(doc)

        assert res["quality_grade"] == "POOR"
        assert len(res["uncertain_fields"]) == 2

    @pytest.mark.parametrize(
        ("status", "status_reason", "conf", "pages"),
        [
            ("UNREADABLE", "Password-protected PDF", None, 1),
            ("CORRUPTED", "Invalid PDF header", None, 0),
            ("MISSING", "File not found", None, 0),
            ("VALID", None, 0.30, 1),
            ("VALID", None, 0.0, 1),
            ("VALID", None, 0.90, 0),
        ],
    )
    def test_unreadable_conditions(self, status, status_reason, conf, pages):
        doc = _make_doc(
            status=status,
            status_reason=status_reason,
            mean_ocr_confidence=conf,
            page_count=pages,
        )
        res = assess_document_quality(doc)

        assert res["quality_grade"] == "UNREADABLE"
        assert res["mean_ocr_confidence"] == conf
        assert len(res["guidance"]) >= 1
        if status_reason:
            assert any(status_reason in g for g in res["guidance"])


class TestTrackDocumentExpiry:
    def test_valid_document(self):
        doc = _make_doc(fields={"issue_date": _date_field("15/08/2024")})
        res = track_document_expiry(doc, as_of=date(2026, 11, 29), validity_years=3)

        assert res["issue_date"] == "2024-08-15"
        assert res["expiry_date"] == "2027-08-15"
        assert res["days_remaining"] == (date(2027, 8, 15) - date(2026, 11, 29)).days
        assert res["expiry_status"] == "VALID"

    def test_expiring_soon_within_30_days_and_exact_expiry_day(self):
        doc = _make_doc(fields={"issue_date": _date_field("15/08/2023")})

        res_30 = track_document_expiry(doc, as_of=date(2026, 7, 16), validity_years=3)
        assert res_30["expiry_date"] == "2026-08-15"
        assert res_30["days_remaining"] == 30
        assert res_30["expiry_status"] == "EXPIRING_SOON"

        res_0 = track_document_expiry(doc, as_of=date(2026, 8, 15), validity_years=3)
        assert res_0["days_remaining"] == 0
        assert res_0["expiry_status"] == "EXPIRING_SOON"

        res_31 = track_document_expiry(doc, as_of=date(2026, 7, 15), validity_years=3)
        assert res_31["days_remaining"] == 31
        assert res_31["expiry_status"] == "VALID"

    def test_expired_document(self):
        doc = _make_doc(fields={"issue_date": _date_field("15/08/2023")})
        res = track_document_expiry(doc, as_of=date(2026, 8, 16), validity_years=3)

        assert res["issue_date"] == "2023-08-15"
        assert res["expiry_date"] == "2026-08-15"
        assert res["days_remaining"] == -1
        assert res["expiry_status"] == "EXPIRED"

    def test_leap_day_feb_29_clamped_to_feb_28_in_non_leap_year(self):
        doc = _make_doc(fields={"issue_date": _date_field("29/02/2024")})

        # 2024 + 3 = 2027 (non-leap) -> expiry 2027-02-28
        res_on_anniv = track_document_expiry(doc, as_of=date(2027, 2, 28), validity_years=3)
        assert res_on_anniv["issue_date"] == "2024-02-29"
        assert res_on_anniv["expiry_date"] == "2027-02-28"
        assert res_on_anniv["days_remaining"] == 0
        assert res_on_anniv["expiry_status"] == "EXPIRING_SOON"

        res_day_after = track_document_expiry(doc, as_of=date(2027, 3, 1), validity_years=3)
        assert res_day_after["expiry_date"] == "2027-02-28"
        assert res_day_after["days_remaining"] == -1
        assert res_day_after["expiry_status"] == "EXPIRED"

        # 2024 + 4 = 2028 (leap year) -> expiry 2028-02-29
        res_leap = track_document_expiry(doc, as_of=date(2027, 12, 1), validity_years=4)
        assert res_leap["expiry_date"] == "2028-02-29"
        assert res_leap["expiry_status"] == "VALID"

    def test_future_issue_date_invalid(self):
        doc = _make_doc(fields={"issue_date": _date_field("20/12/2026")})
        res = track_document_expiry(doc, as_of=date(2026, 11, 29), validity_years=3)

        assert res["issue_date"] == "2026-12-20"
        assert res["expiry_date"] is None
        assert res["days_remaining"] is None
        assert res["expiry_status"] == "FUTURE_DATE_INVALID"

    @pytest.mark.parametrize(
        "raw_date",
        [
            "05/06/2024",      # Ambiguous DD/MM vs MM/DD
            "??/05/2024",      # Unreadable markers
            "31/02/2024",      # Invalid calendar date
            "not a date",      # Unparseable string
        ],
    )
    def test_ambiguous_and_unparseable_dates_route_to_uncertain(self, raw_date):
        doc = _make_doc(fields={"issue_date": _date_field(raw_date)})
        res = track_document_expiry(doc, as_of=date(2026, 11, 29), validity_years=3)

        assert res["issue_date"] is None
        assert res["expiry_date"] is None
        assert res["days_remaining"] is None
        assert res["expiry_status"] == "UNCERTAIN"

    def test_uncertain_field_flag_routes_to_uncertain(self):
        doc = _make_doc(
            fields={
                "issue_date": _date_field(
                    "15/08/2024",
                    is_uncertain=True,
                    uncertainty_reason="Low OCR confidence on year digit",
                    evidence_state=EvidenceState.LOW_CONFIDENCE,
                )
            }
        )
        res = track_document_expiry(doc, as_of=date(2026, 11, 29), validity_years=3)
        assert res["expiry_status"] == "UNCERTAIN"
        assert res["issue_date"] is None

    def test_not_present_when_missing_or_empty(self):
        doc_no_field = _make_doc(fields={})
        res_missing = track_document_expiry(doc_no_field, as_of=date(2026, 11, 29))
        assert res_missing["expiry_status"] == "NOT_PRESENT"
        assert res_missing["issue_date"] is None
        assert res_missing["expiry_date"] is None
        assert res_missing["days_remaining"] is None

        doc_empty_field = _make_doc(fields={"issue_date": _date_field("   ")})
        res_empty = track_document_expiry(doc_empty_field, as_of=date(2026, 11, 29))
        assert res_empty["expiry_status"] == "NOT_PRESENT"

    def test_unreadable_doc_without_issue_date_is_uncertain(self):
        doc = _make_doc(status="UNREADABLE", fields={})
        res = track_document_expiry(doc, as_of=date(2026, 11, 29))
        assert res["expiry_status"] == "UNCERTAIN"

    def test_indic_numeral_date_supported(self):
        doc = _make_doc(fields={"issue_date": _date_field("१५/०८/२०२४")})
        res = track_document_expiry(doc, as_of=date(2026, 11, 29), validity_years=3)
        assert res["issue_date"] == "2024-08-15"
        assert res["expiry_date"] == "2027-08-15"
        assert res["expiry_status"] == "VALID"

    def test_negative_validity_years_raises(self):
        doc = _make_doc(fields={"issue_date": _date_field("15/08/2024")})
        with pytest.raises(ValueError):
            track_document_expiry(doc, as_of=date(2026, 11, 29), validity_years=-1)
