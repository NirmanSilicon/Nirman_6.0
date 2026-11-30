# DocuReady — Implemented Features (NIRMAN 6.0 `Smarak`)

## Workstream A — Core Document Intelligence
- **Document Quality Assessment (`src/docuready/ingest/quality_assessor.py`):** `QualityAssessment`, `assess_image_quality()`, and `assess_pdf_page_quality()` evaluate blur/sharpness, brightness/contrast, resolution, blank pages, cropping hints, skew, and corrupted/unreadable inputs without fabricating OCR text.
- **OCR Confidence & Uncertainty (`src/docuready/ingest/extractor.py`):** `compute_field_ocr_confidence()` and `assess_field_uncertainty()` surface low-confidence and ambiguous extractions for human review.
- **Document Slot Classification (`src/docuready/ingest/slot_classifier.py`):** Strengthened classification across Aadhaar, PAN, Voter ID, Income, Residence, Caste, Bank Passbook, and Marksheet.

## Workstream B+C — Three-Mode Checking & Scheme Governance
- **Governed Welfare Catalogue (`apps/desktop/src/renderer/utils/checkCatalogues.ts`, `schemeRequirements.ts`):** Expanded State & Central welfare schemes across Education/Scholarship, Pension/Social Support, Farmer/Agriculture, Disability/Assistance, Housing/Livelihood with `approvalState`, `officialSource`, `ruleVersion`, `lastVerificationDate`, `nextReviewDate`, and search/filter helpers.
- **Governance & Fail-Closed Rules (`sidecar/docuready_sidecar.py`, `src/docuready/rules/validator.py`):** Unknown scheme IDs fail closed; advisory/unverified schemes do not bind `RULE-DOC` failures or income ceilings; generic single/grouped checks remain scheme-neutral.

## Workstream D — Applicant Experience & Smart Intake
- **Safe ZIP Intake & Security (`apps/desktop/src/main/security.ts`, `workspace.ts`):** `extractZipSafely()`, `validateZipEntryPath()`, and `validatePdfMagicAndHeader()` enforce traversal rejection, entry count (`50`) and uncompressed size (`100MB`) caps, compression-ratio limits, allowed extensions (`.pdf`, `.png`, `.jpg`, `.jpeg`), and temp cleanup.
- **Smart Intake UI (`apps/desktop/src/renderer/components/DocumentIntake.tsx`):** Drag-and-drop, multi-file selection, missing-document checklist, warning explanations, replace-document and clear-session controls.

## Workstream E — Evidence Explorer & Human OCR Correction
- **Human Correction Store (`src/docuready/evidence/ocr_corrections.py`):** `OcrCorrectionStore` & `OcrCorrectionRecord` preserve `original_ocr_value`, store `corrected_value` separately with `source="HUMAN_CORRECTION"`, audit trail, and `clear()`.
- **Review UI (`apps/desktop/src/renderer/components/FindingPanel.tsx`):** Clear status distinction (`PASS`, `FAIL`, `REVIEW`, `UNCERTAIN`, `NOT_APPLICABLE`), provenance display, and inline human OCR correction controls.

## Workstream F — Reporting, Exports & Redaction
- **Privacy Redaction (`src/docuready/report/redact.py`):** `redact_aadhaar()`, `redact_pan()`, `redact_bank_account()`, `redact_phone()`, `strip_filesystem_paths()`, and `SafeLogFilter`.
- **Dual Reports (`src/docuready/report/exporter.py`):** `build_applicant_report_dict()`, `generate_applicant_report_markdown()`, `build_technical_report_dict()`, `generate_technical_report_markdown()`, and `generate_missing_document_checklist_markdown()`.

## Workstream G — Indic OCR & Localization
- **Indic Normalization & Script Routing (`src/docuready/normalize/normalizer.py`, `src/docuready/ingest/script_router.py`):** Odia (`୦-୯`) & Devanagari (`०-९`) numeral normalization, Indian currency (`₹`, Lakh, Crore), Indian date parsing, and extensible `ScriptSpec` registry (`register_indic_script()`).
- **UI Localization (`apps/desktop/src/renderer/utils/i18n.ts`):** `SUPPORTED_LANGUAGES` (`en`, `hi`, `or`) and `t()` helper with English fallback.

## Workstream H+I — Desktop UX, Diagnostics & Packaging
- **Settings, Diagnostics & Licensing Honesty (`apps/desktop/src/renderer/components/SettingsAndAbout.tsx`):** Language selector, reduced-motion preference, local diagnostics without PII, and explicit `C-LIC-01` (`pymupdf` AGPLv3) internal-qualification notice.
- **Windows Packaging (`apps/desktop/forge.config.ts`):** Squirrel.Windows (`MakerSquirrel`, `DocuReady-${appVersion}-Setup.exe`) and portable ZIP (`MakerZIP`) with bundled sidecar and `tessdata_extra`.

## Workstream J — Product Differentiators
- **Readiness, Expiry & Version Comparison (`src/docuready/evidence/readiness.py`):** `compute_application_readiness()` (explicitly labeled as human-review readiness, not approval probability), `extract_expiry_status()`, and `compare_document_versions()`.
- **Results & Comparison UI (`apps/desktop/src/renderer/components/ResultsExperience.tsx`, `CrossDocComparison.tsx`):** Readiness breakdown, expiry indicators, and side-by-side document comparison.
