# NIRMAN 6.0 — Loop 11 Demo Feature Audit

**Repository:** `Smarak-padhi/Nirman_6.0`  
**Branch:** `Smarak`  
**Audited Baseline SHA:** `0c872e7fb3675ec19d3ac9aa8c8269de36f1c0fd`  
**Date:** 2026-11-29  

---

## 1. Inspected Workflows & UI Architecture

The desktop application (`apps/desktop/src/renderer/main.tsx`) and Python sidecar (`sidecar/docuready_sidecar.py`) implement three primary document-checking workflows:

| Workflow Mode | ID (`CheckMode`) | UI Entry Point | Backend Execution |
|---|---|---|---|
| **Single Document Check** | `single_document` | Step 1 mode card -> Step 2 searchable `DOCUMENT_TYPE_CATALOGUE` dropdown (`AADHAAR`, `INCOME_CERT`, `RESIDENCE_CERT`, `MARKSHEET`, `BANK_PASSBOOK`, `CASTE_CERT`, `APPLICATION_FORM`, plus basic-OCR types like `PAN_CARD`, `VOTER_ID`, `BIRTH_CERT`, etc.) | `AuditPipeline.load_and_audit_packet(..., check_mode="single_document", explicit_document_type=...)` — checks file integrity, OCR legibility, format, and single-document field extraction without scheme ceilings or missing-slot FAILs. |
| **Grouped Document Check** | `grouped_documents` | Step 1 mode card -> Step 2 `DOCUMENT_GROUPS` dropdown (`student_scholarship`, `pension_social`, `housing_residence`, `disability_support`, `farmer_agriculture`, `livelihood_ration`, `custom_group`) | `AuditPipeline.load_and_audit_packet(..., check_mode="grouped_documents")` — evaluates cross-document consistency (name, DOB, bank/reference numbers), duplicate detection, and evidence graph without scheme ceilings. |
| **Welfare Scheme Check** | `welfare_scheme` | Step 1 mode card -> Step 2 searchable & jurisdiction-filterable `SUPPORTED_SCHEMES` dropdown (13 governed entries) | `AuditPipeline.load_and_audit_packet(..., check_mode="welfare_scheme")` — uses `SchemeConfig` for `odisha_post_matric` / `general_scholarship`, and safely downgrades `*_advisory` schemes to `grouped_documents` so unverified/advisory entries never fabricate statutory FAILs. |

---

## 2. Supported Formats, Intake, & Preview Behavior

- **File Dialog Filters (`apps/desktop/src/main/ipc.ts`):** `*.pdf`, `*.png`, `*.jpg`, `*.jpeg`.
- **Archive Intake (`apps/desktop/src/main/workspace.ts`):** Safe `.zip` extraction with zip-slip, compression-ratio, entry-count, and uncompressed-size guards.
- **Sidecar Limits (`sidecar/docuready_sidecar.py`):** Max `20` documents per packet, max `50 MB` per file, max `50` pages per document, non-empty (`> 0` bytes) required.
- **Document Preview (`DocumentReviewView.tsx` / `EvidenceViewer.tsx`):** Page-level preview and evidence bounding-box highlighting with side-by-side OCR text vs. human correction audit trail (`corrections:record`).

---

## 3. Extraction, OCR & Validation Pipeline

- **PDF & Image Extraction (`src/docuready/ingest/extractor.py`):**
  - Digital PDF text extraction via PyMuPDF/Pdfium backend.
  - Image & scanned-PDF OCR via Tesseract (`eng`, `ori`, `hin`) with adaptive preprocessing and deskew (`adaptive_ocr.py`, `deskew.py`, `tesseract_discovery.py`).
  - Document classification by filename patterns and content (`slot_classifier.py`, `detect_document_type`).
- **Validation (`src/docuready/rules/validator.py`, `src/docuready/rules/engine.py`):**
  - `DocuReadyValidator` (legacy/desktop `SchemeConfig` mode) and `PackExecutionEngine` (YAML pack mode).
  - YAML packs present in `packs/`:
    - `packs/generic.demo/pack.yaml` (`status: draft`, income ceiling `250000.0`, min academic `50.0%`, target state `ODISHA`).
    - `packs/odisha.subhadra/pack.yaml` (`status: demo_snapshot`, effective `2024-09-05` to `2025-03-31`, `as_of_required: true`, age `21–59` as of `2024-07-01`).

---

## 4. Report Generation & Output Locations

- **Desktop UI (`ResultsExperience.tsx` & `apps/desktop/src/main/ipc.ts`):**
  - Supports **Markdown (`.md`)** and **JSON (`.json`)** export via `dialog.showSaveDialog` (`docuready_report_<packetId>.md` / `.json`).
  - **Not Implemented in Desktop UI:** PDF or PNG report export is not implemented in `report:export`.
- **Python Reporting (`src/docuready/report/readiness_report.py` & `exporter.py`):**
  - Supports `applicant`, `reviewer`, and `technical` Markdown/JSON perspective reports with PII redaction (`redact.py`).

---

## 5. Existing Fixtures & Defects Identified During Inspection

1. **Duplicate IPC Handler Registration (`apps/desktop/src/main/ipc.ts`):**
   - `ipcMain.handle("corrections:record", ...)` is registered twice (lines 273 and 339), which causes Electron to throw `Error: Attempted to register a second handler for 'corrections:record'` during startup. **Must be fixed in 11.5.**
2. **Sidecar Scheme Registry Mismatch (`sidecar/docuready_sidecar.py`):**
   - The UI `SUPPORTED_SCHEMES` dropdown exposes 13 schemes, but `_resolve_scheme_config` in `sidecar/docuready_sidecar.py` only registers 4 (`odisha_post_matric`, `general_scholarship`, `pm_kisan_advisory`, `odisha_madhu_babu_pension_advisory`). Selecting any of the other 9 `*_advisory` schemes in the UI causes `UNSUPPORTED_SCHEME` on audit. **Must be fixed in 11.5.**
3. **Existing Synthetic Data:** `synthetic_data/` contains `pkt_01_clean` through `pkt_08_ambiguous_evidence`, `pkt_loop3_demo`, `pkt_realistic_demo`, `attack_corpus/`, and `skew_corpus/`. Loop 11 will create a clean, self-contained `demo_assets/` directory with clearly watermarked synthetic documents tailored for live presentation.
