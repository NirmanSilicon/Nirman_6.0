# DocuReady × NIRMAN 6.0 — Loop 2 Implemented Features

1. **Test Recovery & Circular Import Fix:**
   - Restored SHA-256 tessdata discovery (`src/docuready/ingest/tesseract_discovery.py`) and 9-feature logistic `ConfidenceCalibrator` (`src/docuready/evidence/calibrator.py`) from `14c6d77`.
   - Eliminated top-level circular import in `src/docuready/normalize/normalizer.py` by inlining ISO/IEC 7064 Verhoeff tables.
2. **Human OCR Correction (`src/docuready/evidence/human_corrections.py`):**
   - Immutable `HumanCorrectionRecord` and session-scoped `HumanCorrectionStore` preserving `original_ocr_value` separately from `corrected_value`, with ISO UTC timestamps, `is_uncertain_before` tracking, and PII-redacted export.
   - Wired into sidecar (`record_correction`, cleared on `clear_session`), Electron IPC (`corrections:record`), preload (`recordCorrection`), and `ResultsExperience`.
3. **Smart Intake & ZIP Security (`src/docuready/ingest/batch_intake.py`):**
   - `safe_extract_zip()` with per-packet directory isolation, path-traversal rejection, symlink/reparse-point blocking, decompression-bomb streaming byte limits, and extension allow-listing (`.pdf`, `.png`, `.jpg`, `.jpeg`).
4. **Application Readiness & Reporting (`src/docuready/report/readiness_report.py`):**
   - Mode-aware `build_readiness_summary()` and `render_readiness_markdown()` for `single_document`, `grouped_documents`, and `welfare_scheme`, with PII redaction and explicit non-approval-probability disclaimer.
5. **Document Quality & Expiry Assistant (`src/docuready/evidence/quality_and_expiry.py`):**
   - `assess_document_quality()` (`GOOD` / `FAIR` / `POOR` / `UNREADABLE`) and `track_document_expiry()` (calendar anniversary, leap-day Feb 29 -> Feb 28, future-date guard, `UNCERTAIN` routing).
6. **Explainable Evidence Explorer UI (`apps/desktop/src/renderer/components/EvidenceExplorerPanel.tsx`):**
   - Displays real `EvidenceProvenanceDTO` (honest `"Page unavailable"` when `null`), bounding-box coordinates, original OCR vs human-corrected values, and inline correction form in `ResultsExperience.tsx`.
