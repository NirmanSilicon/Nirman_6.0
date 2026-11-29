"""Tests for application readiness summary & Markdown report generation."""

from __future__ import annotations

import json
import pathlib
from datetime import date

import pytest

from docuready.pipeline import AuditPipeline
from docuready.report.readiness_report import (
    DISCLAIMER,
    build_readiness_summary,
    render_readiness_markdown,
)

_REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
_SYNTHETIC_DIR = _REPO_ROOT / "synthetic_data"

EXPECTED_DISCLAIMER = (
    "Advisory preparation aid only; readiness score is not an approval "
    "probability or official eligibility decision."
)


def _sample_welfare_public_audit() -> dict:
    return {
        "packet_id": "PKT_TEST_01",
        "scheme_name": "Odisha Post-Matric Scholarship",
        "as_of": "2026-11-13",
        "readiness_score": 40,
        "overall_status": "NOT_READY",
        "findings": [
            {
                "rule_id": "RULE-DOC-01",
                "rule_name": "Mandatory Document Completeness",
                "status": "MISSING",
                "severity": "FATAL",
                "penalty": 35,
                "field": "MANDATORY_DOCUMENT",
                "documents_involved": ["CASTE_CERT"],
                "message": "Mandatory document 'CASTE_CERT' is missing from the application packet.",
                "evidence": [],
                "remediation": "Obtain and upload a valid CASTE_CERT before portal submission.",
                "reason_code": "DOC_ABSENT",
            },
            {
                "rule_id": "RULE-NAME-MISMATCH",
                "rule_name": "Cross-Document Applicant Name Consistency",
                "status": "FAIL",
                "severity": "CRITICAL",
                "penalty": 25,
                "field": "APPLICANT_NAME",
                "documents_involved": ["APPLICATION_FORM", "INCOME_CERT"],
                "message": "Applicant name 'Smruti Nayak' on form differs from 'Smruti Das' on income certificate.",
                "evidence": [
                    {
                        "document_type": "APPLICATION_FORM",
                        "file_name": "application_form.pdf",
                        "raw_snippet": "Name: Smruti Nayak, Aadhaar 2345 6789 0123",
                        "extracted_field": "applicant_name",
                    },
                    {
                        "document_type": "INCOME_CERT",
                        "file_name": "income_cert.pdf",
                        "raw_snippet": "Name: Smruti Das",
                        "extracted_field": "applicant_name",
                    },
                ],
                "remediation": "Ensure applicant name matches across APPLICATION_FORM and INCOME_CERT.",
                "reason_code": "DEFECT_CONFIRMED",
                "match_grade": "CONFLICT",
            },
            {
                "rule_id": "RULE-DOB-UNCERTAIN",
                "rule_name": "Date of Birth Extraction",
                "status": "REVIEW",
                "severity": "REVIEW",
                "penalty": 0,
                "field": "DATE_OF_BIRTH_UNCERTAIN",
                "documents_involved": ["MARKSHEET"],
                "message": "OCR confidence for DOB on MARKSHEET is low; phone +91 98765 43210 seen nearby.",
                "evidence": [
                    {
                        "document_type": "MARKSHEET",
                        "file_name": "marksheet.pdf",
                        "raw_snippet": "DOB: 14/05/2003",
                        "extracted_field": "dob",
                    }
                ],
                "remediation": "Re-scan MARKSHEET at 300 DPI and verify date of birth.",
                "reason_code": "EVIDENCE_UNCERTAIN",
                "match_grade": "AMBIGUOUS",
            },
            {
                "rule_id": "RULE-INC-CEIL-PASS",
                "rule_name": "Statutory Income Ceiling Compliance",
                "status": "PASS",
                "severity": "INFO",
                "penalty": 0,
                "field": "INCOME_CEILING",
                "documents_involved": ["INCOME_CERT"],
                "message": "Certified annual income ₹ 1,20,000 is within ceiling ₹ 2,50,000.",
                "evidence": [
                    {
                        "document_type": "INCOME_CERT",
                        "file_name": "income_cert.pdf",
                        "raw_snippet": "Income Rs. 120000",
                        "extracted_field": "annual_income",
                    }
                ],
                "remediation": "No action required.",
                "reason_code": "CONFIRMED_OK",
            },
        ],
    }


def test_disclaimer_constant_exact_text():
    assert DISCLAIMER == EXPECTED_DISCLAIMER


def test_welfare_scheme_mode_summary_structure_and_counts():
    audit = _sample_welfare_public_audit()
    summary = build_readiness_summary(audit)  # default is welfare_scheme

    assert summary["check_mode"] == "welfare_scheme"
    assert summary["disclaimer"] == EXPECTED_DISCLAIMER
    assert summary["missing_expected_documents"] == ["CASTE_CERT"]
    assert set(summary["documents_received"]) == {
        "APPLICATION_FORM",
        "INCOME_CERT",
        "MARKSHEET",
    }
    assert "CASTE_CERT" not in summary["documents_received"]
    assert summary["validation_findings_count"] == 4
    assert summary["human_review_required"] is True
    assert summary["human_corrections_applied"] == []

    # Uncertain fields captured
    assert len(summary["uncertain_fields"]) == 1
    assert summary["uncertain_fields"][0]["field"] == "DATE_OF_BIRTH_UNCERTAIN"
    assert summary["uncertain_fields"][0]["document_type"] == "MARKSHEET"

    # Cross-document mismatches captured
    assert len(summary["cross_document_mismatches"]) == 1
    mm = summary["cross_document_mismatches"][0]
    assert mm["rule_id"] == "RULE-NAME-MISMATCH"
    assert mm["documents_involved"] == ["APPLICATION_FORM", "INCOME_CERT"]

    # Next actions present and non-empty
    assert len(summary["next_recommended_actions"]) >= 3
    assert any("CASTE_CERT" in action for action in summary["next_recommended_actions"])


def test_single_document_mode_clean_and_review():
    clean_single = {
        "packet_id": "SINGLE_01",
        "scheme_name": "Single Document Check",
        "readiness_score": 100,
        "overall_status": "NO_ISSUES_FOUND",
        "findings": [
            {
                "rule_id": "RULE-SINGLE-01",
                "rule_name": "Single Document Integrity & OCR Check",
                "status": "PASS",
                "severity": "INFO",
                "penalty": 0,
                "field": "SINGLE_DOCUMENT_CHECK",
                "documents_involved": ["INCOME_CERT"],
                "message": "File integrity and OCR extraction completed.",
                "evidence": [
                    {
                        "document_type": "INCOME_CERT",
                        "file_name": "income_cert.pdf",
                        "extracted_field": "document_status",
                    }
                ],
                "remediation": "No action required.",
                "reason_code": "CONFIRMED_OK",
            }
        ],
    }

    summary = build_readiness_summary(clean_single, check_mode="single_document")
    assert summary["check_mode"] == "single_document"
    assert summary["documents_received"] == ["INCOME_CERT"]
    assert summary["missing_expected_documents"] == []
    assert summary["cross_document_mismatches"] == []
    assert summary["uncertain_fields"] == []
    assert summary["validation_findings_count"] == 1
    assert summary["human_review_required"] is False
    assert summary["disclaimer"] == EXPECTED_DISCLAIMER

    # Even if given a multi-doc welfare audit payload, single_document mode ignores missing slots and cross-doc mismatches
    filtered_summary = build_readiness_summary(
        _sample_welfare_public_audit(), check_mode="single_document"
    )
    assert filtered_summary["missing_expected_documents"] == []
    assert filtered_summary["cross_document_mismatches"] == []
    assert filtered_summary["validation_findings_count"] == 1
    assert filtered_summary["uncertain_fields"][0]["field"] == "DATE_OF_BIRTH_UNCERTAIN"
    assert filtered_summary["human_review_required"] is True
    assert filtered_summary["disclaimer"] == EXPECTED_DISCLAIMER


def test_grouped_documents_mode_ignores_mandatory_slots_but_keeps_mismatches():
    audit = _sample_welfare_public_audit()
    summary = build_readiness_summary(audit, check_mode="grouped_documents")

    assert summary["check_mode"] == "grouped_documents"
    assert summary["missing_expected_documents"] == []
    assert summary["disclaimer"] == EXPECTED_DISCLAIMER
    # Excludes RULE-DOC-01 and RULE-INC-CEIL-PASS, keeps name mismatch and dob uncertain
    assert summary["validation_findings_count"] == 2
    assert len(summary["cross_document_mismatches"]) == 1
    assert summary["cross_document_mismatches"][0]["rule_id"] == "RULE-NAME-MISMATCH"
    assert len(summary["uncertain_fields"]) == 1
    assert summary["human_review_required"] is True


def test_invalid_check_mode_raises_value_error():
    with pytest.raises(ValueError, match="Unsupported check_mode"):
        build_readiness_summary({}, check_mode="unknown_mode")


def test_pii_redaction_across_summary_and_markdown():
    raw_audit = {
        "packet_id": "PKT_9876543210",
        "scheme_name": "Scholarship for 'Smruti Nayak'",
        "readiness_score": 50,
        "overall_status": "NEEDS_CHECKS",
        "documents": {
            "AADHAAR": {
                "doc_type": "AADHAAR",
                "status": "VALID",
                "fields": {
                    "aadhaar_number": {
                        "field_name": "aadhaar_number",
                        "raw_value": "2345 6789 0123",
                        "is_uncertain": True,
                        "evidence_state": "LOW_CONFIDENCE",
                        "uncertainty_reason": "Blurred digits for Aadhaar 2345 6789 0123 and PAN ABCDE1234F",
                    }
                },
            }
        },
        "findings": [
            {
                "rule_id": "RULE-BANK-01",
                "rule_name": "Bank Account Consistency",
                "status": "WARN",
                "severity": "WARNING",
                "penalty": 10,
                "field": "BANK_ACCOUNT_MISMATCH",
                "documents_involved": ["BANK_PASSBOOK", "APPLICATION_FORM"],
                "message": (
                    "Mismatch for 'Smruti Nayak': Account: 1000200030123, "
                    "IFSC SBIN0001234, phone +91 98765 43210, income ₹ 2,50,000, "
                    "Aadhaar 2345 6789 0123."
                ),
                "evidence": [
                    {
                        "document_type": "BANK_PASSBOOK",
                        "file_name": "passbook_9876543210.pdf",
                        "raw_snippet": "SECRET RAW SNIPPET 234567890123",
                    }
                ],
                "remediation": "Verify Account: 1000200030123 with 'Smruti Nayak' and PAN ABCDE1234F.",
                "reason_code": "DEFECT_PROBABLE",
                "match_grade": "CONFLICT",
            }
        ],
    }

    corrections = [
        {
            "field": "applicant_name",
            "document_type": "APPLICATION_FORM",
            "old_value": "Smruti Nayak",
            "new_value": "Smruti Ranjan Nayak",
            "reason": "Applicant phone +91 98765 43210 confirmed 'Smruti Ranjan Nayak' with Aadhaar 2345 6789 0123",
        },
        {
            "field": "aadhaar_number",
            "document_type": "AADHAAR",
            "old_value": "2345 6789 0123",
            "new_value": "2345 6789 9999",
            "note": "Account: 1000200030123 IFSC SBIN0001234 Rs. 180000",
        },
    ]

    summary = build_readiness_summary(
        raw_audit, check_mode="welfare_scheme", corrections=corrections
    )
    markdown = render_readiness_markdown(summary)

    serialized = json.dumps(summary, ensure_ascii=False)
    for blob in (serialized, markdown):
        assert "2345 6789 0123" not in blob
        assert "234567890123" not in blob
        assert "98765 43210" not in blob
        assert "9876543210" not in blob
        assert "1000200030123" not in blob
        assert "ABCDE1234F" not in blob
        assert "SBIN0001234" not in blob
        assert "Smruti Nayak" not in blob
        assert "Smruti Ranjan Nayak" not in blob
        assert "2,50,000" not in blob
        assert "180000" not in blob
        assert "SECRET RAW SNIPPET" not in blob

    # Masked tokens are preserved appropriately
    assert "XXXX-XXXX-0123" in serialized
    assert "••••••••10" in serialized
    assert "••••••••0123" in serialized
    assert "[REDACTED PAN]" in serialized
    assert "[REDACTED IFSC]" in serialized
    assert "₹[REDACTED]" in serialized
    assert "[REDACTED NAME]" in serialized
    assert len(summary["human_corrections_applied"]) == 2
    assert any(
        "re-run" in a.lower() for a in summary["next_recommended_actions"]
    )


def test_render_readiness_markdown_sections_and_direct_pii_safety():
    summary = build_readiness_summary(
        _sample_welfare_public_audit(),
        check_mode="welfare_scheme",
        corrections=[
            {
                "field": "applicant_name",
                "document_type": "APPLICATION_FORM",
                "old_value": "Smruti Nayak",
                "new_value": "Smruti Das",
            }
        ],
    )
    md = render_readiness_markdown(summary)

    assert "# DocuReady Preparation & Readiness Report" in md
    assert "## Applicant Summary" in md
    assert "### Documents Received" in md
    assert "### Missing Expected Documents" in md
    assert "### Next Recommended Actions" in md
    assert "## Technical Summary" in md
    assert "### Uncertain Fields Requiring Verification" in md
    assert "### Cross-Document Mismatches" in md
    assert "### Human Corrections Applied" in md
    assert EXPECTED_DISCLAIMER in md
    assert "not an approval probability" in md.lower()

    # Direct call to render_readiness_markdown with an unredacted custom summary must still redact PII
    unredacted_custom = {
        "check_mode": "single_document",
        "packet_id": "PKT_CUSTOM",
        "scheme_name": "Single Check",
        "readiness_score": 80,
        "overall_status": "NEEDS_CHECKS",
        "documents_received": ["AADHAAR"],
        "missing_expected_documents": [],
        "validation_findings_count": 1,
        "uncertain_fields": [
            {
                "field": "aadhaar_number",
                "document_type": "AADHAAR",
                "reason_code": "EVIDENCE_UNCERTAIN",
                "reason": "Could not confirm Aadhaar 2345 6789 0123 for 'Smruti Nayak'",
            }
        ],
        "cross_document_mismatches": [],
        "human_review_required": True,
        "human_corrections_applied": [],
        "next_recommended_actions": ["Confirm phone +91 98765 43210"],
    }
    direct_md = render_readiness_markdown(unredacted_custom)
    assert "2345 6789 0123" not in direct_md
    assert "98765 43210" not in direct_md
    assert "Smruti Nayak" not in direct_md
    assert "XXXX-XXXX-0123" in direct_md
    assert "••••••••10" in direct_md
    assert EXPECTED_DISCLAIMER in direct_md


def test_integration_with_real_audit_pipeline_packets():
    pipeline = AuditPipeline(as_of=date(2026, 11, 13))

    # 1. Clean packet
    clean_res, _ = pipeline.load_and_audit_packet(
        str(_SYNTHETIC_DIR / "pkt_01_clean"),
        packet_id="PKT_01_CLEAN",
        check_mode="welfare_scheme",
    )
    clean_summary = build_readiness_summary(
        clean_res.to_public_dict(canonical=True), check_mode="welfare_scheme"
    )
    assert clean_summary["missing_expected_documents"] == []
    assert clean_summary["cross_document_mismatches"] == []
    assert clean_summary["human_review_required"] is False
    assert clean_summary["disclaimer"] == EXPECTED_DISCLAIMER
    assert "NO_ISSUES_FOUND" in render_readiness_markdown(clean_summary)

    # 2. Missing certificate packet
    missing_res, _ = pipeline.load_and_audit_packet(
        str(_SYNTHETIC_DIR / "pkt_05_missing_certificate"),
        packet_id="PKT_05_MISSING",
        check_mode="welfare_scheme",
    )
    missing_summary = build_readiness_summary(
        missing_res.to_public_dict(canonical=True), check_mode="welfare_scheme"
    )
    assert len(missing_summary["missing_expected_documents"]) >= 1
    assert missing_summary["human_review_required"] is True
    assert missing_summary["disclaimer"] == EXPECTED_DISCLAIMER

    # 3. Name conflict packet in grouped_documents mode
    conflict_res, _ = pipeline.load_and_audit_packet(
        str(_SYNTHETIC_DIR / "pkt_02_name_conflict"),
        packet_id="PKT_02_CONFLICT",
        check_mode="grouped_documents",
    )
    conflict_summary = build_readiness_summary(
        conflict_res.to_public_dict(canonical=True), check_mode="grouped_documents"
    )
    assert conflict_summary["missing_expected_documents"] == []
    assert len(conflict_summary["cross_document_mismatches"]) >= 1
    assert conflict_summary["human_review_required"] is True

    # 4. Single document mode on clean packet directory with explicit_document_type
    single_res, _ = pipeline.load_and_audit_packet(
        str(_SYNTHETIC_DIR / "pkt_01_clean"),
        packet_id="PKT_01_SINGLE",
        check_mode="single_document",
    )
    single_summary = build_readiness_summary(
        single_res.to_public_dict(canonical=True), check_mode="single_document"
    )
    assert single_summary["missing_expected_documents"] == []
    assert single_summary["cross_document_mismatches"] == []
    assert single_summary["disclaimer"] == EXPECTED_DISCLAIMER
