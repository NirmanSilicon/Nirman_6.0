"""Tests for Workstream B+C: Scheme Governance, Approval States, and Scheme-Neutral Safety."""

from datetime import date
import tempfile
from docuready.domain.models import (
    DocumentType,
    ExtractedDocument,
    ExtractedField,
    FindingStatus,
)
from docuready.pipeline import AuditPipeline
from docuready.rules.validator import DocuReadyValidator, SchemeConfig
from sidecar.docuready_sidecar import _resolve_scheme_config


def _make_doc(doc_type: DocumentType, fields: dict) -> ExtractedDocument:
    return ExtractedDocument(
        doc_type=doc_type,
        file_name=f"{doc_type.value}.pdf",
        file_path=f"{doc_type.value}.pdf",
        fields={
            k: ExtractedField(field_name=k, value=v, raw_value=str(v), confidence=0.95)
            for k, v in fields.items()
        },
    )


def test_generic_single_doc_does_not_apply_scholarship_income_ceiling():
    cfg = SchemeConfig(
        name="Generic Single Document Check",
        income_ceiling=None,
        enforce_income_ceiling=False,
        mandatory_documents=[],
    )
    validator = DocuReadyValidator(scheme_config=cfg, as_of=date(2026, 11, 29))
    doc = _make_doc(
        DocumentType.INCOME_CERT,
        {"annual_income": "900000", "applicant_name": "Asha Devi"},
    )
    result = validator.validate_packet("pkt-generic", {DocumentType.INCOME_CERT: doc})
    income_failures = [
        f for f in result.findings
        if "INCOME" in f.rule_id and f.status == FindingStatus.FAIL
    ]
    assert income_failures == []


def test_positive_income_exceeding_scholarship_ceiling_fails_when_enforced():
    cfg = SchemeConfig(
        name="Odisha Post-Matric Scholarship",
        income_ceiling=250000.0,
        enforce_income_ceiling=True,
    )
    validator = DocuReadyValidator(scheme_config=cfg, as_of=date(2026, 11, 29))
    doc = _make_doc(
        DocumentType.INCOME_CERT,
        {"annual_income": "450000", "applicant_name": "Asha Devi"},
    )
    result = validator.validate_packet("pkt-scholarship", {DocumentType.INCOME_CERT: doc})
    assert any(f.status == FindingStatus.FAIL for f in result.findings)


def test_unknown_scheme_id_fails_closed():
    try:
        _resolve_scheme_config("unknown.nonexistent.scheme.v99")
        assert False, "Expected ValueError for unknown scheme_id"
    except ValueError as exc:
        assert "Unsupported scheme_id" in str(exc)


def test_advisory_scheme_approval_states_do_not_bind_mandatory_doc_failures():
    for scheme_id in ("pm_kisan_advisory", "odisha_madhu_babu_pension_advisory"):
        cfg = _resolve_scheme_config(scheme_id)
        assert cfg.enforce_income_ceiling is False
        assert cfg.mandatory_documents == []
        with tempfile.TemporaryDirectory() as tmpdir:
            pipeline = AuditPipeline(scheme_config=cfg)
            res, _ = pipeline.load_and_audit_packet(
                packet_dir=tmpdir,
                packet_id=f"pkt-{scheme_id}",
                check_mode="welfare_scheme",
            )
            doc_missing_fails = [
                f for f in res.findings
                if f.rule_id.startswith("RULE-DOC-") and f.status == FindingStatus.FAIL
            ]
            assert doc_missing_fails == [], f"Advisory scheme {scheme_id} must not bind RULE-DOC FAIL"
