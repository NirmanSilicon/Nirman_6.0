"""Applicant Workflow & Session Management for DocuReady 2.0 (Work Package A6).

Provides an explicit, backend-authoritative workflow state machine:
  NO_APPLICATION -> APPLICATION_INITIALIZED -> SCHEME_SELECTED
  -> DOCUMENTS_BEING_ADDED -> READY_FOR_VALIDATION -> VALIDATED
  -> EXECUTING_SCHEME -> RESULTS_AVAILABLE / REVIEW_REQUIRED / RECOVERABLE_ERROR

Uses existing scheme packs (packs/), PackExecutionEngine, and AuditPipeline.
Does not implement A7 replacement-history or re-audit invalidation lifecycles.
"""

from __future__ import annotations

import os
import shutil
import sys
import tempfile
import uuid
from datetime import date
from enum import Enum
from pathlib import Path
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from docuready.domain.enums import Readiness, SlotState, Status
from docuready.domain.models import DOC_TYPE_LABELS, SlotStatusSummary
from docuready.pipeline import AuditPipeline
from docuready.report.redact import redact_audit_result_dict
from docuready.rules.loader import load_pack
from docuready.rules.primitives import resolve_doc_type


def _resolve_default_packs_root() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        meipass_packs = Path(sys._MEIPASS) / "packs"
        if meipass_packs.is_dir():
            return meipass_packs
    return Path(__file__).resolve().parents[2] / "packs"


_DEFAULT_PACKS_ROOT = _resolve_default_packs_root()
_SUPPORTED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}
_MAX_FILE_BYTES = 50 * 1024 * 1024


class WorkflowStage(str, Enum):
    NO_APPLICATION = "NO_APPLICATION"
    APPLICATION_INITIALIZED = "APPLICATION_INITIALIZED"
    SCHEME_SELECTED = "SCHEME_SELECTED"
    DOCUMENTS_BEING_ADDED = "DOCUMENTS_BEING_ADDED"
    READY_FOR_VALIDATION = "READY_FOR_VALIDATION"
    VALIDATED = "VALIDATED"
    EXECUTING_SCHEME = "EXECUTING_SCHEME"
    RESULTS_AVAILABLE = "RESULTS_AVAILABLE"
    REVIEW_REQUIRED = "REVIEW_REQUIRED"
    RECOVERABLE_ERROR = "RECOVERABLE_ERROR"


class SchemeSlotInfo(BaseModel):
    slot_id: str
    display_name: str
    required: bool
    ocr_langs: List[str] = Field(default_factory=lambda: ["eng"])
    supported_doc_type: Optional[str] = None


class SchemeMetadata(BaseModel):
    scheme_id: str
    version: str
    status: str
    display_name: str
    as_of_required: bool = False
    slots: List[SchemeSlotInfo] = Field(default_factory=list)


class RejectedFileInfo(BaseModel):
    file_name: str
    reason: str


class UploadResult(BaseModel):
    accepted: List[str] = Field(default_factory=list)
    rejected: List[RejectedFileInfo] = Field(default_factory=list)


class ApplicantSessionState(BaseModel):
    app_id: str
    scheme_id: str
    as_of: str
    stage: WorkflowStage
    scheme_metadata: SchemeMetadata
    staged_documents: List[str] = Field(default_factory=list)
    slot_statuses: List[SlotStatusSummary] = Field(default_factory=list)
    audit_result: Optional[Dict[str, Any]] = None
    last_error: Optional[str] = None


def _display_name_for_pack(pack_id: str) -> str:
    labels = {
        "generic.demo": "Post-Matric Scholarship (Generic Demo)",
        "odisha.subhadra": "Odisha Subhadra Yojana (Demo Snapshot)",
    }
    return labels.get(pack_id, pack_id)


def resolve_scheme_pack_dir(scheme_id: str, packs_root: Optional[Path] = None) -> Path:
    """Resolve scheme_id to an existing pack directory, failing closed if unknown."""
    if not isinstance(scheme_id, str) or not scheme_id.strip():
        raise ValueError("scheme_id must be a non-empty string.")
    root = (packs_root or _DEFAULT_PACKS_ROOT).resolve()
    if not root.is_dir():
        raise ValueError(f"Packs root directory not found: {root}")

    candidate = (root / scheme_id.strip()).resolve()
    if candidate.parent != root or not (candidate / "pack.yaml").is_file():
        raise ValueError(f"Unsupported or unknown scheme_id '{scheme_id}'.")
    return candidate


def get_scheme_metadata(scheme_id: str, packs_root: Optional[Path] = None) -> SchemeMetadata:
    """Load authoritative SchemeMetadata from a pack directory."""
    pack_dir = resolve_scheme_pack_dir(scheme_id, packs_root=packs_root)
    pack, _ = load_pack(pack_dir)
    slots: List[SchemeSlotInfo] = []
    for s_name, s_def in (pack.doc_slots or {}).items():
        dt = resolve_doc_type(s_name)
        display_name = (
            DOC_TYPE_LABELS.get(dt, s_name.replace("_", " ").title())
            if dt is not None
            else s_name.replace("_", " ").title()
        )
        slots.append(
            SchemeSlotInfo(
                slot_id=s_name,
                display_name=display_name,
                required=bool(s_def.required),
                ocr_langs=list(s_def.ocr_langs),
                supported_doc_type=dt.value if dt is not None else None,
            )
        )
    return SchemeMetadata(
        scheme_id=pack.pack_id,
        version=pack.version,
        status=pack.status.value,
        display_name=_display_name_for_pack(pack.pack_id),
        as_of_required=bool(pack.as_of_required),
        slots=slots,
    )


def list_available_schemes(packs_root: Optional[Path] = None) -> List[SchemeMetadata]:
    """Enumerate all valid scheme packs from packs_root deterministically."""
    root = (packs_root or _DEFAULT_PACKS_ROOT).resolve()
    if not root.is_dir():
        return []
    schemes: List[SchemeMetadata] = []
    for entry in sorted(root.iterdir(), key=lambda p: p.name):
        if entry.is_dir() and (entry / "pack.yaml").is_file():
            schemes.append(get_scheme_metadata(entry.name, packs_root=root))
    return schemes


class _SessionRecord:
    def __init__(self, state: ApplicantSessionState, workspace_dir: Path, packs_root: Path):
        self.state = state
        self.workspace_dir = workspace_dir
        self.packs_root = packs_root


class ApplicantWorkflowManager:
    """In-memory, workspace-backed manager for isolated applicant workflow sessions."""

    def __init__(self, base_workspace: Optional[Path] = None, packs_root: Optional[Path] = None):
        self.packs_root = (packs_root or _DEFAULT_PACKS_ROOT).resolve()
        self.base_workspace = Path(base_workspace) if base_workspace else Path(tempfile.mkdtemp(prefix="docuready-wf-"))
        self.base_workspace.mkdir(parents=True, exist_ok=True)
        self._sessions: Dict[str, _SessionRecord] = {}

    def _require_session(self, app_id: str) -> _SessionRecord:
        if not isinstance(app_id, str) or app_id not in self._sessions:
            raise KeyError(f"Application session '{app_id}' not found.")
        return self._sessions[app_id]

    def get_session(self, app_id: str) -> ApplicantSessionState:
        return self._require_session(app_id).state.model_copy(deep=True)

    def start_application(
        self,
        scheme_id: str,
        as_of: Optional[str] = None,
    ) -> ApplicantSessionState:
        meta = get_scheme_metadata(scheme_id, packs_root=self.packs_root)
        effective_as_of = as_of or date.today().isoformat()
        date.fromisoformat(effective_as_of)

        app_id = f"app-{uuid.uuid4().hex[:12]}"
        ws_dir = self.base_workspace / app_id
        ws_dir.mkdir(parents=True, exist_ok=True)

        state = ApplicantSessionState(
            app_id=app_id,
            scheme_id=meta.scheme_id,
            as_of=effective_as_of,
            stage=WorkflowStage.SCHEME_SELECTED,
            scheme_metadata=meta,
        )
        self._sessions[app_id] = _SessionRecord(state=state, workspace_dir=ws_dir, packs_root=self.packs_root)
        return state.model_copy(deep=True)

    def select_scheme(self, app_id: str, scheme_id: str) -> ApplicantSessionState:
        rec = self._require_session(app_id)
        meta = get_scheme_metadata(scheme_id, packs_root=rec.packs_root)
        rec.state.scheme_id = meta.scheme_id
        rec.state.scheme_metadata = meta
        rec.state.slot_statuses = []
        rec.state.audit_result = None
        rec.state.last_error = None
        rec.state.stage = (
            WorkflowStage.READY_FOR_VALIDATION
            if rec.state.staged_documents
            else WorkflowStage.SCHEME_SELECTED
        )
        return rec.state.model_copy(deep=True)

    def add_documents(
        self, app_id: str, file_paths: List[str]
    ) -> tuple[ApplicantSessionState, UploadResult]:
        rec = self._require_session(app_id)
        rec.state.stage = WorkflowStage.DOCUMENTS_BEING_ADDED
        accepted: List[str] = []
        rejected: List[RejectedFileInfo] = []

        for raw_path in file_paths:
            p = Path(raw_path)
            name = p.name or str(raw_path)
            if not p.is_file():
                rejected.append(RejectedFileInfo(file_name=name, reason="File does not exist."))
                continue
            if p.suffix.lower() not in _SUPPORTED_EXTENSIONS:
                rejected.append(
                    RejectedFileInfo(
                        file_name=name,
                        reason=f"Unsupported file format '{p.suffix}'. Supported: PDF, PNG, JPG.",
                    )
                )
                continue
            size = p.stat().st_size
            if size == 0:
                rejected.append(RejectedFileInfo(file_name=name, reason="File is empty (0 bytes)."))
                continue
            if size > _MAX_FILE_BYTES:
                rejected.append(RejectedFileInfo(file_name=name, reason="File exceeds 50MB limit."))
                continue

            dest = rec.workspace_dir / p.name
            shutil.copy2(p, dest)
            if p.name not in rec.state.staged_documents:
                rec.state.staged_documents.append(p.name)
            accepted.append(p.name)

        rec.state.audit_result = None
        rec.state.slot_statuses = []
        if rec.state.staged_documents:
            rec.state.stage = WorkflowStage.READY_FOR_VALIDATION
            rec.state.last_error = None if not rejected else "; ".join(f"{r.file_name}: {r.reason}" for r in rejected)
        else:
            rec.state.stage = WorkflowStage.RECOVERABLE_ERROR if rejected else WorkflowStage.SCHEME_SELECTED
            if rejected:
                rec.state.last_error = "; ".join(f"{r.file_name}: {r.reason}" for r in rejected)

        return rec.state.model_copy(deep=True), UploadResult(accepted=accepted, rejected=rejected)

    def _run_pipeline(self, rec: _SessionRecord) -> tuple[Any, Dict[Any, Any]]:
        pack_dir = resolve_scheme_pack_dir(rec.state.scheme_id, packs_root=rec.packs_root)
        allow_draft = rec.state.scheme_id == "generic.demo"
        pipeline = AuditPipeline(
            as_of=date.fromisoformat(rec.state.as_of),
            pack_dir=pack_dir,
            allow_draft=allow_draft,
        )
        return pipeline.load_and_audit_packet(
            str(rec.workspace_dir),
            packet_id=rec.state.app_id,
            as_of=date.fromisoformat(rec.state.as_of),
        )

    def validate_documents(self, app_id: str) -> ApplicantSessionState:
        rec = self._require_session(app_id)
        if not rec.state.staged_documents:
            rec.state.stage = WorkflowStage.RECOVERABLE_ERROR
            rec.state.last_error = "No documents staged for validation."
            raise ValueError(rec.state.last_error)

        try:
            audit_res, _ = self._run_pipeline(rec)
        except Exception as exc:
            rec.state.stage = WorkflowStage.RECOVERABLE_ERROR
            rec.state.last_error = str(exc)
            raise

        rec.state.slot_statuses = list(audit_res.slot_statuses)
        needs_review = any(s.needs_review or s.action_required for s in audit_res.slot_statuses)
        rec.state.stage = WorkflowStage.REVIEW_REQUIRED if needs_review else WorkflowStage.VALIDATED
        rec.state.last_error = None
        return rec.state.model_copy(deep=True)

    def execute_scheme(self, app_id: str) -> ApplicantSessionState:
        rec = self._require_session(app_id)
        if not rec.state.staged_documents:
            rec.state.stage = WorkflowStage.RECOVERABLE_ERROR
            rec.state.last_error = "No documents staged for scheme execution."
            raise ValueError(rec.state.last_error)

        rec.state.stage = WorkflowStage.EXECUTING_SCHEME
        try:
            audit_res, _ = self._run_pipeline(rec)
        except Exception as exc:
            rec.state.stage = WorkflowStage.RECOVERABLE_ERROR
            rec.state.last_error = str(exc)
            raise

        public_dict = redact_audit_result_dict(audit_res.to_public_dict(canonical=True))
        rec.state.audit_result = public_dict
        rec.state.slot_statuses = list(audit_res.slot_statuses)
        has_review = audit_res.overall_status != Readiness.NO_ISSUES_FOUND or any(
            f.resolved_status in (Status.REVIEW, Status.FAIL, Status.MISSING)
            for f in audit_res.findings
        )
        rec.state.stage = WorkflowStage.REVIEW_REQUIRED if has_review else WorkflowStage.RESULTS_AVAILABLE
        rec.state.last_error = None
        return rec.state.model_copy(deep=True)
