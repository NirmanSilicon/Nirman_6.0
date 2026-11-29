# DocuReady × NIRMAN 6.0 — Loop 3 Implemented Features

## 1. Real Evidence Explorer & Provenance Navigation
- **Files:** `apps/desktop/src/renderer/components/EvidenceExplorerPanel.tsx`, `apps/desktop/src/renderer/components/ResultsExperience.tsx`, `apps/desktop/tests/evidenceExplorer.test.ts`
- Finding-level navigation (`Previous finding` / `Next finding`, `Finding X of Y`) and per-finding evidence pagination (`Evidence X of Y`).
- Strict provenance gating (`canInspectEvidenceRegion`, `isValidPageNumber`, `isValidBoundingBox`): blocks fake clickable links when coordinates or page numbers are missing or invalid.
- Separated OCR snippet (`evidence-ocr-snippet`), normalized rule status (`evidence-rule-status`), and manual reviewer correction (`evidence-human-correction`).

## 2. Multi-Applicant Batch Workspace & Isolation
- **Files:** `src/docuready/ingest/packet_workspace.py`, `tests/test_packet_workspace.py`
- Isolated per-packet staging directories under `root_dir` via `BatchPacketWorkspace.create_packet` and `import_zip_packet`.
- Enforces `PacketIsolationError` against cross-applicant mixing, symlinks, empty files, duplicate filenames, and unmanaged paths.
- Full packet lifecycle management (`QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`, `CANCELLED`), retry, cancel, filter, and cleanup.

## 3. Scheme Governance & Rule Versioning
- **Files:** `src/docuready/rules/governance.py`, `tests/test_scheme_governance.py`
- `SchemeGovernanceRegistry` with `ApprovalState` (`OFFICIAL_SOURCE_VERIFIED`, `SECONDARY_SOURCE_ONLY`, `UNVERIFIED`, `EXPIRED`, `CONFLICTING`, `HUMAN_REVIEW_REQUIRED`).
- Non-auto-activating draft registration, explicit approver & `OFFICIAL_SOURCE_VERIFIED` enforcement, deterministic `as_of` window validation, and `compare_versions` field-level diffing.

## 4. Three-Perspective Readiness Reporting & Sidecar Export
- **Files:** `src/docuready/report/readiness_report.py`, `sidecar/docuready_sidecar.py`, `tests/test_readiness_report.py`
- `render_applicant_report`: plain-language checklist without internal jargon.
- `render_reviewer_report`: evidence references, OCR vs. human-corrected values, uncertainty queue, statutory citations, and audit history.
- `render_technical_report`: extraction quality telemetry, validation counts, warnings/errors, and runtime version metadata.
- Exposed over sidecar JSON-RPC via `export_perspective_report`.

## 5. Indic OCR Evaluation & Language Quality Harness
- **Files:** `src/docuready/evidence/indic_eval.py`, `tests/test_indic_eval.py`
- Unicode NFC-normalized `compute_cer` and `compute_wer` using exact two-row Levenshtein distance.
- `evaluate_indic_samples` with strict separation between `synthetic` (`NON_PRODUCTION_REPRESENTATIVE_SYNTHETIC`) and `real_world` evaluation buckets, per-language/script metrics, and failure taxonomy.
