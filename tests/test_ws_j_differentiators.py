"""Tests for Workstream J: Application Readiness Score, Expiry Tracker, and Document Comparison."""

from __future__ import annotations

from datetime import date

from docuready.evidence.readiness import (
    READINESS_DISCLAIMER,
    ReadinessScore,
    compare_document_versions,
    compute_application_readiness,
    extract_expiry_status,
)


class TestApplicationReadiness:
    def test_ready_for_review_band_and_components(self) -> None:
        result = compute_application_readiness(
            required_documents=["ID_CARD", "INCOME_PROOF", "ADDRESS_PROOF"],
            present_documents=["ID_CARD", "INCOME_PROOF", "ADDRESS_PROOF"],
            ocr_confidences=[0.95, 0.92, 0.98],
            rule_results=[{"status": "PASS"}, {"status": "PASS"}],
            cross_doc_checks=[{"status": "EXACT_MATCH"}],
        )
        assert isinstance(result, ReadinessScore)
        assert 90 <= result.score <= 100
        assert result.band == "READY_FOR_REVIEW"
        assert set(result.components.keys()) == {
            "document_completeness",
            "ocr_quality",
            "rule_pass_rate",
            "cross_doc_consistency",
        }
        assert result.components["document_completeness"] == 100.0
        assert "human review" in result.disclaimer.lower()
        assert "not an official approval probability" in result.disclaimer.lower()
        assert result.disclaimer == READINESS_DISCLAIMER

    def test_needs_attention_band_on_warnings_and_low_ocr(self) -> None:
        result = compute_application_readiness(
            required_documents=["ID_CARD", "INCOME_PROOF"],
            present_documents=["ID_CARD", "INCOME_PROOF"],
            ocr_confidences=[0.55, 0.60],
            rule_results=[{"status": "PASS"}, {"status": "WARN"}, {"status": "FAIL"}],
            cross_doc_checks=[{"status": "POSSIBLE_MATCH"}],
        )
        assert 50 <= result.score < 80
        assert result.band == "NEEDS_ATTENTION"

    def test_incomplete_band_when_required_docs_missing(self) -> None:
        result = compute_application_readiness(
            required_documents=["ID_CARD", "INCOME_PROOF", "ADDRESS_PROOF"],
            present_documents=["ID_CARD"],
            ocr_confidences=[0.90],
            rule_results=[{"status": "PASS"}],
            cross_doc_checks=[],
        )
        assert result.components["document_completeness"] < 60.0
        assert result.band == "INCOMPLETE"

    def test_empty_packet_returns_zero_incomplete(self) -> None:
        result = compute_application_readiness(
            required_documents=["ID_CARD", "INCOME_PROOF"],
            present_documents=[],
        )
        assert result.score == 0
        assert result.band == "INCOMPLETE"

    def test_deterministic_output(self) -> None:
        kwargs = dict(
            required_documents=3,
            present_documents=3,
            ocr_confidences=[0.88, 0.91],
            rule_results=["PASS", "WARN", "PASS"],
            cross_doc_checks=["EXACT_MATCH", "DISCREPANCY"],
        )
        assert compute_application_readiness(**kwargs) == compute_application_readiness(**kwargs)


class TestExpiryTracker:
    def test_valid_expiry_date(self) -> None:
        res = extract_expiry_status("2027-06-30", as_of="2026-11-28")
        assert res.status == "VALID"
        assert res.expiry_date == "2027-06-30"
        assert res.days_remaining is not None and res.days_remaining > 30

    def test_expiring_soon_within_threshold(self) -> None:
        res = extract_expiry_status("2026-12-15", as_of=date(2026, 11, 28), soon_threshold_days=30)
        assert res.status == "EXPIRING_SOON"
        assert res.days_remaining == 17

    def test_expired_date(self) -> None:
        res = extract_expiry_status("15 Nov 2026", as_of="2026-11-28")
        assert res.status == "EXPIRED"
        assert res.days_remaining == -13

    def test_unambiguous_dmy_slash_date(self) -> None:
        res = extract_expiry_status("Valid until 25/12/2026", as_of="2026-11-28")
        assert res.status == "EXPIRING_SOON"
        assert res.expiry_date == "2026-12-25"

    def test_uncertain_on_ambiguous_or_invalid_dates(self) -> None:
        assert extract_expiry_status(None, as_of="2026-11-28").status == "UNCERTAIN"
        assert extract_expiry_status("", as_of="2026-11-28").status == "UNCERTAIN"
        assert extract_expiry_status("202X-99-99", as_of="2026-11-28").status == "UNCERTAIN"
        # Ambiguous DD/MM vs MM/DD
        assert extract_expiry_status("04/05/2027", as_of="2026-11-28").status == "UNCERTAIN"


class TestDocumentComparison:
    def test_compare_flat_document_versions(self) -> None:
        doc_a = {
            "full_name": "Asha Verma",
            "dob": "1992-04-10",
            "address": "12 MG Road",
            "legacy_id": "OLD-001",
        }
        doc_b = {
            "full_name": "Asha Verma",
            "dob": "1992-04-11",
            "address": "12 MG Road",
            "expiry_date": "2028-01-01",
        }
        diff = compare_document_versions(doc_a, doc_b)
        assert diff.has_changes is True
        assert diff.added == {"expiry_date": "2028-01-01"}
        assert diff.removed == {"legacy_id": "OLD-001"}
        assert "dob" in diff.changed
        assert diff.changed["dob"].old_value == "1992-04-10"
        assert diff.changed["dob"].new_value == "1992-04-11"
        assert diff.unchanged == {"full_name": "Asha Verma", "address": "12 MG Road"}

    def test_compare_nested_fields_and_identical_docs(self) -> None:
        doc_a = {"fields": {"name": "Ravi", "income": 50000}}
        doc_b = {"fields": [{"field": "name", "value": "Ravi"}, {"field": "income", "value": 50000}]}
        diff = compare_document_versions(doc_a, doc_b)
        assert diff.has_changes is False
        assert diff.added == {}
        assert diff.removed == {}
        assert diff.changed == {}
        assert diff.unchanged == {"name": "Ravi", "income": 50000}
