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
    render_applicant_report,
    render_readiness_markdown,
    render_reviewer_report,
    render_technical_report,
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
    pipeline = AuditPipeline(as_of=date(2026, 11, 13), use_legacy_validator=True)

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


def test_render_applicant_report_plain_language_and_no_jargon():
    audit = _sample_welfare_public_audit()
    summary = build_readiness_summary(audit, check_mode="welfare_scheme")
    report = render_applicant_report(summary)

    # Required sections & plain-language content
    assert "## Overview" in report
    assert "## Documents Received" in report
    assert "## Missing Documents" in report
    assert "## Checks Passed" in report
    assert "## Needs Correction" in report
    assert "## Human Review" in report
    assert "## Next Steps" in report

    # Friendly document names appear
    assert "Scheme Application Form" in report
    assert "Income Certificate" in report
    assert "Academic Marksheet" in report
    assert "Caste Certificate" in report

    # Passed check, correction needed, human review, next steps
    assert "Statutory Income Ceiling Compliance" in report
    assert "Cross-Document Applicant Name Consistency" in report
    assert "A person should review" in report
    assert "1." in report

    # Explicit non-approval-probability disclaimer
    assert EXPECTED_DISCLAIMER in report
    assert "not an approval probability" in report.lower()

    # Zero internal rule jargon
    for jargon in (
        "RULE-DOC-01",
        "RULE-NAME-MISMATCH",
        "RULE-DOB-UNCERTAIN",
        "RULE-INC-CEIL-PASS",
        "DOC_ABSENT",
        "DEFECT_CONFIRMED",
        "EVIDENCE_UNCERTAIN",
        "CONFIRMED_OK",
        "NO_ISSUES_FOUND",
        "NEEDS_CHECKS",
        "NOT_READY",
        "welfare_scheme",
        "single_document",
        "grouped_documents",
        "CASTE_CERT",
        "INCOME_CERT",
        "APPLICATION_FORM",
        "MARKSHEET",
        "OCR",
    ):
        assert jargon not in report


def test_render_applicant_report_clean_and_mode_variants():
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
                "evidence": [],
                "remediation": "No action required.",
                "reason_code": "CONFIRMED_OK",
            }
        ],
    }
    summary = build_readiness_summary(clean_single, check_mode="single_document")
    report = render_applicant_report(summary)
    assert "Ready — No Issues Found in Pre-Check" in report
    assert "No extra human review is needed" in report
    assert "No corrections needed." in report
    assert "Not applicable for this check" in report
    assert "OCR" not in report
    assert "RULE-SINGLE-01" not in report
    assert EXPECTED_DISCLAIMER in report


def test_render_reviewer_report_sections_evidence_corrections_and_history():
    audit = _sample_welfare_public_audit()
    audit["scheme_rule_reference"] = "Odisha Post-Matric Guidelines 2026"
    audit["rule_version"] = "2026.11-baseline"
    audit["review_status"] = "HUMAN_REVIEW_REQUIRED"
    audit["approval_state"] = "PENDING_VERIFICATION"
    audit["findings"][0]["statutory_reference"] = "Clause 4.1: Mandatory Caste Certificate"
    audit["findings"][1]["statutory_reference"] = "Clause 5.1: Name Consistency Across Packet"
    audit["findings"][1]["evidence"][0].update(
        {
            "page_number": 2,
            "bounding_box": [10.0, 20.0, 200.0, 40.0],
            "extraction_method": "NATIVE_VECTOR",
            "ocr_confidence": 0.94,
        }
    )
    audit["audit_history"] = [
        {
            "run_id": "run-1-abc123",
            "status": "SUPERSEDED",
            "overall_status": "NOT_READY",
            "readiness_score": 25,
            "created_at": "2026-11-12T10:00:00Z",
        },
        {
            "run_id": "run-2-def456",
            "parent_run_id": "run-1-abc123",
            "status": "ACTIVE",
            "overall_status": "NOT_READY",
            "readiness_score": 40,
            "created_at": "2026-11-13T10:00:00Z",
            "replacement_event": {
                "slot": "INCOME_CERT",
                "old_file_name": "/tmp/secret/old_income.pdf",
                "new_file_name": "C:\\Users\\smara\\Docs\\income_cert.pdf",
                "reason": "Re-uploaded clearer scan for 'Smruti Nayak'",
            },
        },
    ]
    audit["comparison"] = {
        "previous_run_id": "run-1-abc123",
        "current_run_id": "run-2-def456",
        "score_delta": 15,
        "previous_status": "NOT_READY",
        "current_status": "NOT_READY",
    }

    corrections = [
        {
            "correction_id": "corr-1-1234",
            "doc_type": "MARKSHEET",
            "field_name": "dob",
            "original_ocr_value": "14/05/2008",
            "corrected_value": "14/05/2003",
            "source": "human_reviewer",
            "timestamp": "2026-11-13T10:05:00Z",
            "reason": "Verified against original marksheet scan",
            "is_uncertain_before": True,
        }
    ]

    summary = build_readiness_summary(audit, check_mode="welfare_scheme", corrections=corrections)
    report = render_reviewer_report(summary, audit, corrections=corrections)

    # Review status & metadata
    assert "## Review Status" in report
    assert "HUMAN_REVIEW_REQUIRED" in report
    assert "PENDING_VERIFICATION" in report
    assert "PKT_TEST_01" in report

    # Findings & Evidence References
    assert "## Findings & Evidence References" in report
    assert "RULE-DOC-01" in report
    assert "RULE-NAME-MISMATCH" in report
    assert "RULE-DOB-UNCERTAIN" in report
    assert "page=2" in report
    assert "confidence=0.94" in report
    assert "NATIVE_VECTOR" in report
    assert "[REDACTED EVIDENCE SNIPPET]" in report

    # Original OCR vs Corrected Values
    assert "## Original OCR vs Corrected Values" in report
    assert "Original OCR:" in report
    assert "Corrected:" in report
    assert "uncertain_before=True" in report
    assert "Verified against original marksheet scan" in report

    # Uncertainty
    assert "## Uncertainty & Verification Queue" in report
    assert "DATE_OF_BIRTH_UNCERTAIN" in report

    # Rule references
    assert "## Rule References" in report
    assert "Odisha Post-Matric Guidelines 2026" in report
    assert "2026.11-baseline" in report
    assert "Clause 4.1: Mandatory Caste Certificate" in report
    assert "Clause 5.1: Name Consistency Across Packet" in report

    # Audit history (and sanitized filenames)
    assert "## Audit History" in report
    assert "run-1-abc123" in report
    assert "run-2-def456" in report
    assert "old_income.pdf" in report
    assert "income_cert.pdf" in report
    assert "/tmp/secret" not in report
    assert "C:\\Users\\smara" not in report
    assert "score_delta=15" in report
    assert EXPECTED_DISCLAIMER in report


def test_render_technical_report_with_and_without_diagnostics():
    audit = _sample_welfare_public_audit()
    summary = build_readiness_summary(audit, check_mode="welfare_scheme")

    # Without diagnostics
    minimal_report = render_technical_report(summary)
    assert "## Processing Details" in minimal_report
    assert "## Extraction Quality" in minimal_report
    assert "## Validation Counts" in minimal_report
    assert "## Errors & Warnings" in minimal_report
    assert "## Version Metadata" in minimal_report
    assert "Total Findings:** 4" in minimal_report
    assert "0.1.0" in minimal_report
    assert EXPECTED_DISCLAIMER in minimal_report

    # With rich diagnostics
    diagnostics = {
        "execution_time_ms": 142.8,
        "timestamp": "2026-11-13T10:15:00Z",
        "documents_processed": 3,
        "pages_processed": 5,
        "ocr_backend": "tesseract",
        "pdf_backend": "pymupdf",
        "stages": {"ingest": "42ms", "extract": "78ms", "validate": "22ms"},
        "extraction_quality": {
            "mean_ocr_confidence": 0.87,
            "deskew_applied": True,
            "low_confidence_fields_count": 1,
        },
        "documents": {
            "MARKSHEET": {
                "status": "VALID",
                "extraction_method": "OCR_FALLBACK",
                "mean_ocr_confidence": 0.72,
                "page_count": 2,
            }
        },
        "errors": ["Failed to read page 2 barcode on CASTE_CERT"],
        "warnings": ["Low DPI detected on MARKSHEET"],
        "version_metadata": {
            "rule_version": "2026.11-baseline",
            "schema_version": "v2.1",
            "tesseract_version": "5.3.3",
        },
    }
    full_report = render_technical_report(summary, diagnostics=diagnostics)
    assert "142.8" in full_report
    assert "tesseract" in full_report
    assert "pymupdf" in full_report
    assert "mean_ocr_confidence=0.87" in full_report
    assert "OCR_FALLBACK" in full_report
    assert "[ERROR] Failed to read page 2 barcode" in full_report
    assert "[WARNING] Low DPI detected" in full_report
    assert "2026.11-baseline" in full_report
    assert "v2.1" in full_report
    assert "5.3.3" in full_report


def test_pii_canary_redaction_across_all_three_report_perspectives():
    canaries = [
        "2345 6789 0123",
        "234567890123",
        "98765 43210",
        "9876543210",
        "1000200030123",
        "ABCDE1234F",
        "SBIN0001234",
        "Smruti Nayak",
        "Smruti Ranjan Nayak",
        "2,50,000",
        "180000",
        "smruti.canary@example.org",
        "SECRET RAW SNIPPET",
        "RAW OCR CANARY TEXT",
        "C:\\Users\\canary_user\\Temp\\secret_doc.pdf",
        "/tmp/canary_upload/income.pdf",
    ]

    raw_audit = {
        "packet_id": "PKT_CANARY_01",
        "scheme_name": "Scholarship for 'Smruti Nayak' (smruti.canary@example.org)",
        "readiness_score": 45,
        "overall_status": "NOT_READY",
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
                        "uncertainty_reason": "Unclear Aadhaar 2345 6789 0123 and email smruti.canary@example.org",
                    }
                },
            }
        },
        "findings": [
            {
                "rule_id": "RULE-BANK-01",
                "rule_name": "Bank Account Consistency",
                "status": "FAIL",
                "severity": "CRITICAL",
                "penalty": 25,
                "field": "BANK_ACCOUNT_MISMATCH",
                "documents_involved": ["BANK_PASSBOOK", "APPLICATION_FORM"],
                "statutory_reference": "Clause 7.2 Bank Verification for 'Smruti Nayak'",
                "message": (
                    "Mismatch for 'Smruti Nayak': Account: 1000200030123, "
                    "IFSC SBIN0001234, phone +91 98765 43210, income ₹ 2,50,000, "
                    "Aadhaar 2345 6789 0123, email smruti.canary@example.org."
                ),
                "evidence": [
                    {
                        "document_type": "BANK_PASSBOOK",
                        "file_name": "C:\\Users\\canary_user\\Temp\\secret_doc.pdf",
                        "page_number": 1,
                        "extracted_field": "account_number",
                        "extraction_method": "OCR_FALLBACK",
                        "ocr_confidence": 0.65,
                        "raw_snippet": "SECRET RAW SNIPPET 234567890123",
                    }
                ],
                "remediation": "Verify Account: 1000200030123 with 'Smruti Nayak' and PAN ABCDE1234F.",
                "reason_code": "DEFECT_CONFIRMED",
                "match_grade": "CONFLICT",
            }
        ],
        "audit_history": [
            {
                "run_id": "run-1-canary",
                "status": "ACTIVE",
                "overall_status": "NOT_READY",
                "readiness_score": 45,
                "replacement_event": {
                    "slot": "INCOME_CERT",
                    "old_file_name": "/tmp/canary_upload/income.pdf",
                    "new_file_name": "C:\\Users\\canary_user\\Temp\\secret_doc.pdf",
                    "reason": "Replaced file from /tmp/canary_upload/income.pdf for 'Smruti Nayak'",
                },
            }
        ],
    }

    corrections = [
        {
            "doc_type": "APPLICATION_FORM",
            "field_name": "applicant_name",
            "original_ocr_value": "Smruti Nayak",
            "corrected_value": "Smruti Ranjan Nayak",
            "source": "reviewer smruti.canary@example.org",
            "reason": "Phone +91 98765 43210 confirmed Aadhaar 2345 6789 0123",
        },
        {
            "doc_type": "INCOME_CERT",
            "field_name": "annual_income",
            "original_ocr_value": "180000",
            "corrected_value": "2,50,000",
            "note": "Account: 1000200030123 IFSC SBIN0001234 PAN ABCDE1234F",
        },
    ]

    diagnostics = {
        "execution_time_ms": 99.1,
        "processing": {
            "source_path": "C:\\Users\\canary_user\\Temp\\secret_doc.pdf",
            "raw_text": "RAW OCR CANARY TEXT 2345 6789 0123",
        },
        "extraction_quality": {
            "mean_ocr_confidence": 0.74,
            "file_path": "/tmp/canary_upload/income.pdf",
        },
        "documents": {
            "INCOME_CERT": {
                "file_path": "/tmp/canary_upload/income.pdf",
                "raw_ocr_text": "RAW OCR CANARY TEXT",
                "applicant_name": "Smruti Nayak",
                "annual_income": "180000",
            }
        },
        "errors": [
            "Failed reading /tmp/canary_upload/income.pdf for 'Smruti Nayak' PAN ABCDE1234F"
        ],
        "warnings": [
            "Low confidence near phone +91 98765 43210 and email smruti.canary@example.org"
        ],
        "version_metadata": {"rule_version": "2026.11-baseline"},
    }

    summary = build_readiness_summary(
        raw_audit, check_mode="welfare_scheme", corrections=corrections
    )
    applicant_md = render_applicant_report(summary)
    reviewer_md = render_reviewer_report(summary, raw_audit, corrections=corrections)
    technical_md = render_technical_report(summary, diagnostics=diagnostics)

    for rendered in (applicant_md, reviewer_md, technical_md):
        assert EXPECTED_DISCLAIMER in rendered
        for canary in canaries:
            assert canary not in rendered, f"PII canary leaked: {canary!r}"

    # Verify masked placeholders exist appropriately
    assert "XXXX-XXXX-0123" in reviewer_md
    assert "••••••••10" in reviewer_md
    assert "••••••••0123" in reviewer_md
    assert "[REDACTED PAN]" in reviewer_md
    assert "[REDACTED IFSC]" in reviewer_md
    assert "[REDACTED NAME]" in reviewer_md
    assert "[REDACTED EMAIL]" in reviewer_md
    assert "[REDACTED EVIDENCE SNIPPET]" in reviewer_md
    assert "[REDACTED PATH]" in technical_md
    assert "[REDACTED RAW OCR]" in technical_md

    # Also test unredacted custom summary passed directly without build_readiness_summary
    unredacted_summary = {
        "check_mode": "welfare_scheme",
        "packet_id": "PKT_DIRECT",
        "scheme_name": "Check for 'Smruti Nayak'",
        "readiness_score": 60,
        "overall_status": "NEEDS_CHECKS",
        "documents_received": ["AADHAAR"],
        "missing_expected_documents": ["CASTE_CERT"],
        "uncertain_fields": [
            {
                "field": "aadhaar_number",
                "document_type": "AADHAAR",
                "reason": "Blur on 2345 6789 0123 at C:\\Users\\canary_user\\Temp\\secret_doc.pdf",
            }
        ],
        "human_corrections_applied": corrections,
        "next_recommended_actions": ["Call +91 98765 43210 or email smruti.canary@example.org"],
    }
    direct_applicant = render_applicant_report(unredacted_summary)
    direct_reviewer = render_reviewer_report(unredacted_summary, raw_audit, corrections=corrections)
    direct_technical = render_technical_report(unredacted_summary, diagnostics=diagnostics)
    for rendered in (direct_applicant, direct_reviewer, direct_technical):
        for canary in canaries:
            assert canary not in rendered, f"Direct-call PII canary leaked: {canary!r}"


def test_renderers_reject_invalid_input_types():
    with pytest.raises(TypeError, match="summary must be a mapping"):
        render_applicant_report("not-a-dict")  # type: ignore[arg-type]
    with pytest.raises(TypeError, match="summary must be a mapping"):
        render_reviewer_report([], {})  # type: ignore[arg-type]
    with pytest.raises(TypeError, match="public_audit must be a mapping"):
        render_reviewer_report({}, "not-a-dict")  # type: ignore[arg-type]
    with pytest.raises(TypeError, match="summary must be a mapping"):
        render_technical_report(None)  # type: ignore[arg-type]
    with pytest.raises(TypeError, match="diagnostics must be a mapping"):
        render_technical_report({}, diagnostics="bad")  # type: ignore[arg-type]
