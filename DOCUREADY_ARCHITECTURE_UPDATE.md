# DocuReady — Architecture Update (NIRMAN 6.0 `Smarak`)

## Key Architectural Additions
- **Quality Gate (`src/docuready/ingest/quality_assessor.py`):** Pre-OCR / post-render image & PDF page quality assessment producing `QualityAssessment` (`GOOD | FAIR | POOR | UNREADABLE`) and routing poor/unreadable inputs to human review.
- **Human OCR Correction Layer (`src/docuready/evidence/ocr_corrections.py`):** Append-only `OcrCorrectionStore` keeping `original_ocr_value` immutable while recording `HUMAN_CORRECTION` overrides separately.
- **Packet Readiness & Comparison (`src/docuready/evidence/readiness.py`):** Deterministic `compute_application_readiness()`, `extract_expiry_status()`, and `compare_document_versions()`.
- **Privacy-First Reporting (`src/docuready/report/redact.py`, `exporter.py`):** Unified `ReportContext` generating redacted Applicant and Technical reports (JSON & Markdown) and Missing-Document Checklists.
- **Safe ZIP Intake (`apps/desktop/src/main/security.ts`, `workspace.ts`):** Bounded ZIP extraction (`MAX_ZIP_ENTRIES=50`, `MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES=100MB`, `MAX_ZIP_COMPRESSION_RATIO=100`, traversal & extension checks).
- **Extensible Indic Routing & UI i18n (`src/docuready/ingest/script_router.py`, `apps/desktop/src/renderer/utils/i18n.ts`):** Registry-driven script detection + `en`/`hi`/`or` UI translations.
- **Backwards-Compatible Pipeline (`src/docuready/pipeline.py`):** `AuditPipeline.__init__` accepts `use_legacy_validator` to preserve compatibility with `cli.py` and golden/redaction suites.
