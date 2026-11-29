"""
End-to-End Audit & Document Ingestion Pipeline for DocuReady MVP
Connects file ingestion, field extraction, validation, and document replacement.
"""

from __future__ import annotations
import os
import sys
import time
from datetime import date, datetime
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple, Union
from docuready.domain.models import (
    DocumentType, ExtractedDocument, AuditResult, FindingStatus
)
from docuready.ingest.extractor import DocumentExtractor, detect_document_type
from docuready.rules.engine import PackExecutionEngine
from docuready.rules.loader import PackLoadError
from docuready.rules.validator import DocuReadyValidator, SchemeConfig
from docuready.report.redact import get_safe_logger
from docuready.evidence.duplicate_detector import (
    DuplicateReport,
    analyze_packet_duplicates,
    build_duplicate_findings,
)
from docuready.evidence.graph import EvidenceGraph, build_evidence_graph

Tuple_Audit = Tuple[AuditResult, Dict[DocumentType, ExtractedDocument]]
logger = get_safe_logger("docuready.pipeline")


def _resolve_default_pack_dir() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        meipass_pack = Path(sys._MEIPASS) / "packs" / "generic.demo"
        if meipass_pack.is_dir():
            return meipass_pack
    return Path(__file__).resolve().parents[2] / "packs" / "generic.demo"


_DEFAULT_PACK_DIR = _resolve_default_pack_dir()


class AuditPipeline:
    def __init__(
        self,
        scheme_config: Optional[SchemeConfig] = None,
        audit_date: Optional[date] = None,
        as_of: Optional[date] = None,
        pack: Optional[Any] = None,
        pack_dir: Optional[Union[Path, str]] = None,
        allow_draft: bool = False,
        use_legacy_validator: Optional[bool] = None,
    ):
        if as_of is not None and audit_date is not None and as_of != audit_date:
            raise ValueError(
                f"Conflicting as_of ({as_of}) and audit_date ({audit_date}) provided"
            )
        if use_legacy_validator is True and (pack is not None or pack_dir is not None):
            raise ValueError(
                "Conflicting execution modes: cannot combine use_legacy_validator=True with pack or pack_dir"
            )
        if scheme_config is not None and (pack is not None or pack_dir is not None):
            raise ValueError(
                "Conflicting execution modes: cannot combine scheme_config with pack or pack_dir"
            )
        if pack is not None and pack_dir is not None:
            raise ValueError(
                "Conflicting pack inputs: provide either pack or pack_dir, not both"
            )
        env_as_of = os.environ.get("DOCUREADY_AS_OF")
        if as_of is not None or audit_date is not None:
            effective_as_of = as_of or audit_date
        elif env_as_of:
            effective_as_of = date.fromisoformat(env_as_of)
        else:
            effective_as_of = date.today()

        self.as_of = effective_as_of
        self.audit_date = effective_as_of
        self.pack_dir = pack_dir
        self.allow_draft = allow_draft
        use_legacy = (use_legacy_validator is True) or (
            use_legacy_validator is None and pack is None and pack_dir is None
        )
        self.use_legacy_validator = use_legacy
        self.extractor = DocumentExtractor()
        if use_legacy:
            self.execution_mode = "legacy"
            self.pack = None
            self.engine: Optional[PackExecutionEngine] = None
            self.validator: Any = DocuReadyValidator(
                scheme_config=scheme_config,
                as_of=self.as_of,
            )
        else:
            self.execution_mode = "pack"
            if pack is not None:
                self.engine = PackExecutionEngine(pack, allow_draft=allow_draft)
            elif pack_dir is not None:
                self.engine = PackExecutionEngine(pack_dir, allow_draft=allow_draft)
            else:
                if not _DEFAULT_PACK_DIR.is_dir():
                    raise PackLoadError(
                        f"Default scheme pack directory not found: {_DEFAULT_PACK_DIR}"
                    )
                self.engine = PackExecutionEngine(_DEFAULT_PACK_DIR, allow_draft=True)
            self.pack = self.engine.pack
            self.validator = self.engine
        self.last_duplicate_report: Optional[DuplicateReport] = None
        self.last_evidence_graph: Optional[EvidenceGraph] = None

    def load_and_audit_packet(
        self,
        packet_dir: str,
        packet_id: Optional[str] = None,
        as_of: Optional[date] = None,
        audit_date: Optional[date] = None,
        progress_callback: Optional[Callable[[Dict[str, Any]], None]] = None,
        check_mode: str = "welfare_scheme",
        explicit_document_type: Optional[DocumentType] = None,
        requested_document_type: Optional[str] = None,
    ) -> Tuple_Audit:
        """
        Ingests all PDF documents in packet_dir, extracts fields with provenance,
        and executes the validation rules.
        """
        if as_of is not None and audit_date is not None and as_of != audit_date:
            raise ValueError(
                f"Conflicting as_of ({as_of}) and audit_date ({audit_date}) provided"
            )
        effective_as_of = as_of or audit_date or self.as_of
        t0 = time.perf_counter()
        pid = packet_id or os.path.basename(packet_dir)
        logger.info("Starting audit for packet_id=%s in directory=%s", pid, os.path.basename(packet_dir))

        # Expected filenames or auto-detect
        type_mapping = {
            "income_cert.pdf": DocumentType.INCOME_CERT,
            "caste_cert.pdf": DocumentType.CASTE_CERT,
            "residence_cert.pdf": DocumentType.RESIDENCE_CERT,
            "marksheet.pdf": DocumentType.MARKSHEET,
            "bank_passbook.pdf": DocumentType.BANK_PASSBOOK,
            "application_form.pdf": DocumentType.APPLICATION_FORM,
            "aadhaar.pdf": DocumentType.AADHAAR
        }

        extracted_docs: Dict[DocumentType, ExtractedDocument] = {}
        all_ingested_docs: List[ExtractedDocument] = []
        slot_collisions: List[Tuple[DocumentType, str, str]] = []
        slot_files: Dict[DocumentType, List[str]] = {}

        def _emit(payload: Dict[str, Any]) -> None:
            if progress_callback is not None:
                try:
                    progress_callback(payload)
                except Exception:
                    pass

        if os.path.exists(packet_dir):
            doc_files = sorted(
                f for f in os.listdir(packet_dir)
                if f.lower().endswith((".pdf", ".png", ".jpg", ".jpeg"))
            )
            doc_total = len(doc_files)
            for idx, file_name in enumerate(doc_files, start=1):
                file_path = os.path.join(packet_dir, file_name)
                expected_type = explicit_document_type or type_mapping.get(file_name.lower())
                _emit({
                    "stage": "document_started",
                    "file_name": file_name,
                    "document_type": expected_type.value if expected_type else None,
                    "doc_index": idx,
                    "doc_total": doc_total,
                })
                extracted = self.extractor.extract_document(file_path, expected_type=expected_type)
                target_slot = expected_type or extracted.doc_type
                slot_files.setdefault(target_slot, []).append(file_name)
                if target_slot in extracted_docs:
                    prev_name = os.path.basename(extracted_docs[target_slot].file_path)
                    slot_collisions.append((target_slot, prev_name, file_name))
                extracted_docs[target_slot] = extracted
                all_ingested_docs.append(extracted)

                # Privacy-safe highlight metadata only (no raw values or snippets)
                highlights = []
                for f in extracted.fields.values():
                    prov = f.provenance
                    highlights.append({
                        "field": f.field_name,
                        "page": prov.page_number if prov else None,
                        "bounding_box": list(prov.bounding_box) if prov and prov.bounding_box else None,
                        "evidence_state": (
                            f.evidence_state.value
                            if hasattr(f.evidence_state, "value")
                            else str(f.evidence_state)
                        ),
                    })
                _emit({
                    "stage": "document_extracted",
                    "file_name": file_name,
                    "document_type": (
                        extracted.doc_type.value
                        if hasattr(extracted.doc_type, "value")
                        else str(extracted.doc_type)
                    ),
                    "page_count": extracted.page_count,
                    "extraction_method": extracted.extraction_method,
                    "doc_index": idx,
                    "doc_total": doc_total,
                    "highlights": highlights,
                })

        # Run validation
        _emit({
            "stage": "validation",
            "doc_total": len(extracted_docs),
        })
        logger.info("Extracted %d documents for packet %s", len(extracted_docs), pid)
        generation_ts = datetime.now().isoformat()
        duplicate_slots = {k: v for k, v in slot_files.items() if len(v) > 1}
        if self.execution_mode == "pack" and self.engine is not None:
            audit_result = self.engine.validate_packet(
                pid,
                extracted_docs,
                as_of=effective_as_of,
                timestamp=generation_ts,
                duplicate_slots=duplicate_slots,
            )
        else:
            audit_result = self.validator.validate_packet(
                pid, extracted_docs, as_of=effective_as_of, timestamp=generation_ts
            )
        unsupported_requested_type = (
            check_mode == "single_document"
            and isinstance(requested_document_type, str)
            and bool(requested_document_type.strip())
            and explicit_document_type is None
        )
        if check_mode == "single_document":
            # Single Document Check: remove unrelated missing-slot, income-ceiling, and multi-doc mismatch findings
            uploaded_slots = {
                (d.doc_type.value if hasattr(d.doc_type, "value") else str(d.doc_type))
                for d in all_ingested_docs
            }
            if unsupported_requested_type:
                # Do not silently apply rules from an auto-classified DocumentType when user picked an unsupported type
                audit_result.findings = [f for f in audit_result.findings if f.rule_id == "RULE-DOC-02"]
            else:
                filtered = []
                for f in audit_result.findings:
                    if f.rule_id in ("RULE-DOC-01", "RULE-INC-01", "RULE-INC-CEIL-PASS"):
                        continue
                    if len(f.documents_involved) >= 2:
                        continue
                    if f.documents_involved and not (set(f.documents_involved) & uploaded_slots):
                        continue
                    filtered.append(f)
                audit_result.findings = filtered
            if not audit_result.findings and all_ingested_docs:
                from docuready.domain.models import EvidenceProvenance, Finding, Severity
                from docuready.domain.enums import Raw, ReasonCode, Status
                first_doc = all_ingested_docs[0]
                dt_val = (
                    requested_document_type.strip()
                    if unsupported_requested_type and requested_document_type
                    else (first_doc.doc_type.value if hasattr(first_doc.doc_type, "value") else str(first_doc.doc_type))
                )
                advisory = Finding(
                    rule_id="RULE-SINGLE-01",
                    rule_name="Single Document Integrity & OCR Check",
                    status=FindingStatus.PASS if first_doc.status == "VALID" else FindingStatus.REVIEW,
                    severity=Severity.INFO if first_doc.status == "VALID" else Severity.REVIEW,
                    penalty=0,
                    field="SINGLE_DOCUMENT_CHECK",
                    documents_involved=[dt_val],
                    message=(
                        f"File integrity and OCR extraction completed for {dt_val} ({first_doc.extraction_method}, {first_doc.page_count} page(s)); no domain-specific rules configured for this type."
                        if unsupported_requested_type and first_doc.status == "VALID"
                        else f"File integrity and OCR extraction completed ({first_doc.extraction_method}, {first_doc.page_count} page(s))."
                        if first_doc.status == "VALID"
                        else f"Document requires human review (status={first_doc.status})."
                    ),
                    evidence=[EvidenceProvenance(document_type=dt_val, file_name=os.path.basename(first_doc.file_path), page_number=1 if first_doc.page_count >= 1 else None, extracted_field="document_status", extraction_method=first_doc.extraction_method, ocr_confidence=first_doc.mean_ocr_confidence)],
                    remediation="No action required." if first_doc.status == "VALID" else "Inspect the uploaded document for legibility.",
                    statutory_reference="DocuReady Single-Document Advisory Check",
                )
                advisory.set_resolution(
                    Raw.SATISFIED if first_doc.status == "VALID" else Raw.INDETERMINATE,
                    Status.PASS if first_doc.status == "VALID" else Status.REVIEW,
                    ReasonCode.CONFIRMED_OK.value if first_doc.status == "VALID" else ReasonCode.EVIDENCE_UNCERTAIN.value,
                )
                audit_result.findings.append(advisory)
            audit_result.readiness_score = max(0, 100 - sum(f.penalty for f in audit_result.findings))
            audit_result.derive_readiness_from_findings()
        elif check_mode == "grouped_documents":
            # Grouped Document Check: do not invent mandatory scheme slots or scheme income ceilings
            audit_result.findings = [
                f for f in audit_result.findings
                if f.rule_id not in ("RULE-DOC-01", "RULE-INC-01", "RULE-INC-CEIL-PASS")
            ]
            audit_result.readiness_score = max(0, 100 - sum(f.penalty for f in audit_result.findings))
            audit_result.derive_readiness_from_findings()

        # Finding #7: Surface same-slot multi-upload collisions as REVIEW instead of silent overwrite
        if slot_collisions:
            from docuready.domain.models import EvidenceProvenance, Finding, Severity
            from docuready.domain.enums import Raw, ReasonCode, Status
            for idx, (slot_dt, prev_f, next_f) in enumerate(slot_collisions, start=1):
                cf = Finding(
                    rule_id=f"RULE-SLOT-COLLISION-{idx:02d}",
                    rule_name="Multiple Files Mapped to Same Document Slot",
                    status=FindingStatus.REVIEW,
                    severity=Severity.REVIEW,
                    penalty=0,
                    field="SLOT_COLLISION",
                    documents_involved=[slot_dt.value],
                    message=f"Multiple uploaded files mapped to {slot_dt.value}; confirm which file is authoritative.",
                    evidence=[EvidenceProvenance(document_type=slot_dt.value, file_name=next_f, extracted_field="slot_collision", extraction_method="NATIVE_VECTOR")],
                    remediation="Remove or reassign duplicate slot uploads before relying on automated checks.",
                    statutory_reference="DocuReady Intake Integrity Safeguard",
                )
                cf.set_resolution(Raw.INDETERMINATE, Status.REVIEW, ReasonCode.EVIDENCE_UNCERTAIN.value)
                audit_result.findings.append(cf)
            audit_result.derive_readiness_from_findings()

        # B4: Privacy-first duplicate detection across all ingested files
        dup_report = analyze_packet_duplicates(all_ingested_docs or list(extracted_docs.values()))
        dup_findings = build_duplicate_findings(dup_report)
        if dup_findings:
            audit_result.findings.extend(dup_findings)
            audit_result.derive_readiness_from_findings()
        self.last_duplicate_report = dup_report
        # B6: Build deterministic evidence relationship graph
        self.last_evidence_graph = build_evidence_graph(
            audit_result, extracted_docs, duplicate_report=dup_report, run_id=f"{pid}:run"
        )
        t1 = time.perf_counter()
        audit_result.execution_time_ms = round((t1 - t0) * 1000.0, 3)
        logger.info(
            "Audit completed for packet %s: status=%s score=%s",
            pid,
            audit_result.overall_status,
            audit_result.readiness_score,
        )

        return audit_result, extracted_docs

    def replace_document_and_reaudit(
        self,
        current_docs: Dict[DocumentType, ExtractedDocument],
        replacement_file_path: str,
        doc_type: DocumentType,
        packet_id: str = "REPLACED_PACKET",
        as_of: Optional[date] = None,
        audit_date: Optional[date] = None,
    ) -> Tuple_Audit:
        """
        Replaces a specific document in current_docs with replacement_file_path and reruns the audit.
        """
        if as_of is not None and audit_date is not None and as_of != audit_date:
            raise ValueError(
                f"Conflicting as_of ({as_of}) and audit_date ({audit_date}) provided"
            )
        effective_as_of = as_of or audit_date or self.as_of
        t0 = time.perf_counter()
        new_docs = dict(current_docs)
        new_doc = self.extractor.extract_document(replacement_file_path, expected_type=doc_type)
        new_docs[doc_type] = new_doc

        generation_ts = datetime.now().isoformat()
        audit_result = self.validator.validate_packet(
            packet_id, new_docs, as_of=effective_as_of, timestamp=generation_ts
        )
        dup_report = analyze_packet_duplicates(list(new_docs.values()))
        dup_findings = build_duplicate_findings(dup_report)
        if dup_findings:
            audit_result.findings.extend(dup_findings)
            audit_result.derive_readiness_from_findings()
        self.last_duplicate_report = dup_report
        self.last_evidence_graph = build_evidence_graph(
            audit_result, new_docs, duplicate_report=dup_report, run_id=f"{packet_id}:run"
        )
        t1 = time.perf_counter()
        audit_result.execution_time_ms = round((t1 - t0) * 1000.0, 3)

        return audit_result, new_docs


Tuple_Audit = tuple[AuditResult, Dict[DocumentType, ExtractedDocument]]
