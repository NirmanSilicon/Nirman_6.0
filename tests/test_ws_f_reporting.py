"""Tests for Workstream F: Reporting, Exports, and Privacy Redaction."""

import json
from docuready.domain.models import (
    AuditResult,
    DocumentType,
    EvidenceProvenance,
    Finding,
    FindingStatus,
    Severity,
)
from docuready.report.exporter import (
    ReportContext,
    build_applicant_report_dict,
    build_technical_report_dict,
    export_applicant_report_json,
    generate_applicant_report_markdown,
    generate_missing_document_checklist_markdown,
)
from docuready.report.redact import redact_aadhaar, redact_pan, strip_filesystem_paths


def _sample_result() -> AuditResult:
    return AuditResult(
        packet_id="pkt-rep-001",
        scheme_name="Odisha Post-Matric Scholarship",
        readiness_score=75,
        overall_status="NEEDS_CHECKS",
        summary_counts={"PASS": 1, "FAIL": 1},
        execution_time_ms=12.5,
        timestamp="2026-11-29T05:22:00Z",
        findings=[
            Finding(
                rule_id="RULE-AADHAAR-01",
                rule_name="Aadhaar Check",
                status=FindingStatus.PASS,
                severity=Severity.INFO,
                field="aadhaar_number",
                documents_involved=[DocumentType.AADHAAR],
                message="Verified Aadhaar 1234 5678 9012 from C:\\Users\\applicant\\AppData\\Local\\Temp\\aadhaar.pdf",
                remediation="No action required.",
                statutory_reference="UIDAI Guidelines",
                evidence=[
                    EvidenceProvenance(
                        document_type=DocumentType.AADHAAR,
                        file_name="aadhaar.pdf",
                        page_number=1,
                        raw_snippet="Aadhaar No: 1234 5678 9012",
                        extracted_field="aadhaar_number",
                        extraction_method="ocr",
                        ocr_confidence=0.92,
                    )
                ],
            ),
            Finding(
                rule_id="RULE-DOC-01",
                rule_name="Income Certificate Required",
                status=FindingStatus.FAIL,
                severity=Severity.CRITICAL,
                field="income_cert",
                documents_involved=[DocumentType.INCOME_CERT],
                message="Income certificate missing from packet",
                remediation="Upload valid Income Certificate.",
                statutory_reference="Odisha Post-Matric Guidelines",
            ),
        ],
    )


def test_redact_aadhaar_pan_and_paths():
    assert redact_aadhaar("1234 5678 9012") == "XXXX-XXXX-9012"
    assert "ABCDE" not in redact_pan("ABCDE1234F")
    stripped = strip_filesystem_paths(r"Failed reading C:\Users\smara\Temp\secret.pdf and /tmp/doc.png")
    assert "C:\\Users" not in stripped
    assert "/tmp/" not in stripped


def test_applicant_and_technical_reports_redact_sensitive_data(tmp_path):
    res = _sample_result()
    ctx = ReportContext(
        check_mode="welfare_scheme",
        scheme_id="odisha.post_matric",
        scheme_rule_version="2026.1",
        scheme_approval_state="OFFICIAL_SOURCE_VERIFIED",
        documents_received=["aadhaar.pdf"],
        documents_missing=["income_cert"],
    )
    app_dict = build_applicant_report_dict(res, ctx)
    tech_dict = build_technical_report_dict(res, ctx)
    app_md = generate_applicant_report_markdown(res, ctx)
    out_file = tmp_path / "applicant_report.json"
    export_applicant_report_json(res, str(out_file), ctx)
    assert out_file.exists()

    serialized = json.dumps(app_dict) + json.dumps(tech_dict) + app_md
    assert "1234 5678 9012" not in serialized
    assert "C:\\Users\\applicant" not in serialized
    assert app_dict["packet_id"] == "pkt-rep-001"
    assert "income_cert" in app_dict["documents_missing"]


def test_missing_document_checklist_markdown():
    res = _sample_result()
    ctx = ReportContext(
        check_mode="grouped_document",
        documents_received=["aadhaar.pdf"],
        documents_missing=["income_cert", "residence_cert"],
    )
    md = generate_missing_document_checklist_markdown(res, ctx)
    assert "income" in md.lower()
