# Demo Output Manifest — NIRMAN 6.0

All files in `demo_outputs/` were generated directly by executing `demo_assets/` through `sidecar/docuready_sidecar.py` (`AuditPipeline` + `redact_audit_result_dict`).

> **Note on Export Formats:** The NIRMAN 6.0 desktop application (`apps/desktop/src/main/ipc.ts`, `ResultsExperience.tsx`) supports **Markdown (`.md`)** and **JSON (`.json`)** report export. PDF and PNG report export are **NOT IMPLEMENTED** in the desktop exporter.

---

## 1. Successful Validation (`demo_outputs/successful_validation/`)

| File | Input Asset | Workflow Mode | Overall Status | Score |
|---|---|---|---|---|
| `single_income_valid.md` / `.json` | `demo_assets/single_document/03_income_certificate_valid_synthetic.pdf` | `single_document` (`INCOME_CERT`) | `NO_ISSUES_FOUND` | `100/100` |
| `welfare_complete.md` / `.json` | `demo_assets/welfare_schemes/odisha_post_matric_complete/` (6 PDFs) | `welfare_scheme` (`odisha_post_matric`) | `NO_ISSUES_FOUND` | `100/100` |

## 2. Warning / Needs-Check Validation (`demo_outputs/warning_validation/`)

| File | Input Asset | Workflow Mode | Overall Status | Score |
|---|---|---|---|---|
| `single_incomplete.md` / `.json` | `demo_assets/single_document/10_incomplete_income_declaration_synthetic.pdf` | `single_document` (`INCOME_CERT`) | `NEEDS_CHECKS` | `70/100` |
| `ocr_low_res_png.md` / `.json` | `demo_assets/ocr_samples/03_low_res_marksheet.png` | `single_document` (`MARKSHEET`) | `NEEDS_CHECKS` | `60/100` |

## 3. Failed / Conflict Validation (`demo_outputs/failed_validation/`)

| File | Input Asset | Workflow Mode | Overall Status | Score |
|---|---|---|---|---|
| `welfare_missing.md` / `.json` | `demo_assets/grouped_documents/bundle_b_missing_doc_rohan_patra/` (4 PDFs) | `welfare_scheme` (`odisha_post_matric`) | `NOT_READY` | `20/100` |
| `welfare_conflict.md` / `.json` | `demo_assets/grouped_documents/bundle_c_conflicting_info_meera_sahoo/` (5 PDFs) | `welfare_scheme` (`odisha_post_matric`) | `NOT_READY` | `0/100` |
