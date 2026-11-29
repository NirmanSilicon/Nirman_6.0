# DocuReady × NIRMAN 6.0 — Loop 3 Architecture Update

**Repository:** `Smarak-padhi/Nirman_6.0` (`Smarak`)  

## Architectural Additions in Loop 3

### 1. Evidence Explorer & Provenance Navigation (`apps/desktop/src/renderer/components/EvidenceExplorerPanel.tsx`, `ResultsExperience.tsx`)
- Added finding-to-finding navigation (`onPrevFinding`, `onNextFinding`, `findingIndex`, `totalFindings`) wired directly from `ResultsExperience.tsx` into `EvidenceExplorerPanel.tsx`.
- Added per-finding multi-evidence pagination (`evidenceIndex`, `clampEvidenceIndex`) when `finding.evidence.length > 1`.
- Enforced strict provenance gating (`canInspectEvidenceRegion`, `isValidPageNumber`, `isValidBoundingBox`): `Jump to page <N> · Inspect region` is rendered only when valid positive page numbers and valid bounding boxes exist; otherwise a non-clickable unavailability reason or `"No region provenance recorded for this finding"` is shown.
- Separated `data-testid="evidence-ocr-snippet"`, `data-testid="evidence-rule-status"`, and `data-testid="evidence-human-correction"` blocks so raw OCR text, rule evaluation, and manual reviewer corrections remain distinct.

### 2. Multi-Applicant Batch Packet Workspace (`src/docuready/ingest/packet_workspace.py`)
- Introduced `BatchPacketWorkspace`, `ApplicantPacketRecord`, `PacketStatus` (`QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`, `CANCELLED`), and `PacketIsolationError`.
- Stages each applicant packet into an isolated per-packet directory under `root_dir`, rejecting cross-applicant file mixing, symlinks, empty files, duplicate filenames, and unmanaged workspace-internal paths.
- Integrates `safe_extract_zip` from `docuready.ingest.batch_intake` via `import_zip_packet(...)` with bounded file count/size limits and automatic directory cleanup on security or validation failure.

### 3. Scheme Governance & Rule Versioning (`src/docuready/rules/governance.py`)
- Introduced `ApprovalState` (`OFFICIAL_SOURCE_VERIFIED`, `SECONDARY_SOURCE_ONLY`, `UNVERIFIED`, `EXPIRED`, `CONFLICTING`, `HUMAN_REVIEW_REQUIRED`), `SchemeRuleVersion` (frozen dataclass), and `SchemeGovernanceRegistry`.
- Enforces fail-closed activation: draft/updated rule versions registered via `register_draft_version` do not auto-activate; `approve_and_activate` requires a non-empty approver, `ApprovalState.OFFICIAL_SOURCE_VERIFIED`, and non-expired `as_of` window.
- `is_binding_allowed` checks active status, `OFFICIAL_SOURCE_VERIFIED`, and inclusive `[effective_from, effective_to]` bounds. `compare_versions` produces structured field-level diffs.

### 4. Three-Perspective Readiness Reporting (`src/docuready/report/readiness_report.py`, `sidecar/docuready_sidecar.py`)
- Preserved `build_readiness_summary` and `render_readiness_markdown` while adding:
  - `render_applicant_report(summary)` — plain-language guidance without internal rule codes/mode jargon, plus non-approval-probability disclaimer.
  - `render_reviewer_report(summary, public_audit, corrections=None)` — review status, redacted evidence references, OCR vs. human-corrected values, uncertainty queue, statutory/rule references, and audit history.
  - `render_technical_report(summary, diagnostics=None)` — extraction telemetry, validation counts, errors/warnings, and `docuready.__version__` / Python version metadata.
- Wired into `sidecar/docuready_sidecar.py` via the new `"export_perspective_report"` JSON-RPC method (`perspective`: `"applicant" | "reviewer" | "technical"`).

### 5. Indic OCR Evaluation & Language Quality Harness (`src/docuready/evidence/indic_eval.py`)
- Added Unicode NFC-normalized `compute_cer` and `compute_wer` (exact two-row Levenshtein distance).
- Added `IndicEvalSample` and `evaluate_indic_samples`, strictly separating `synthetic` (`NON_PRODUCTION_REPRESENTATIVE_SYNTHETIC`) and `real_world` buckets with `strictly_separated: True`, per-language/per-script breakdowns, and failure categorization (`empty_hypothesis`, `catastrophic_length_mismatch`, `high_cer`, `minor_ocr_error`, `script_confusion`, `indic_numeral_error`, `missing_field`, `field_extraction_mismatch`, `normalization_failure`).
