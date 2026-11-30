# NIRMAN 6.0 — Loop 11 Final Demo QA & Readiness Report

**Repository:** `Smarak-padhi/Nirman_6.0`  
**Branch:** `Smarak`  
**Pre-Loop11 Baseline SHA:** `0c872e7fb3675ec19d3ac9aa8c8269de36f1c0fd`  
**Date:** 2026-11-29  

> **Release Gate Notice:** This report certifies **demonstration readiness** only. Mandatory release gates from previous loops (`C-LIC-01` PyMuPDF licensing, clean Windows VM qualification, corpus redistribution provenance, and Deeptiman A7 exclusion) retain their existing `BLOCKED` / `NOT RUN` / `UNVERIFIED` / `EXCLUDED` statuses.

---

## 1. Features Inspected (`NIRMAN_LOOP11_DEMO_FEATURE_AUDIT.md`)
- Three check modes (`single_document`, `grouped_documents`, `welfare_scheme`).
- Document intake (`*.pdf`, `*.png`, `*.jpg`, `*.jpeg`, `.zip` safe extraction, drag-and-drop, file dialogs).
- Extraction & OCR pipeline (digital PDF text + Tesseract OCR `eng`/`ori`/`hin`, deskew, quality assessment).
- Scheme & pack selection (13 UI `SUPPORTED_SCHEMES` entries; `packs/generic.demo`, `packs/odisha.subhadra`).
- Report export (Markdown `.md` and JSON `.json` in desktop UI; PDF/PNG report export is `NOT IMPLEMENTED`).

## 2. Demo Assets Generated (`demo_assets/`)
- Manifest: `demo_assets/DEMO_ASSET_MANIFEST.md`
- Demo Guide: `demo_assets/README.md`
- All assets are 100% synthetic, contain no real citizen PII or government seals, and are stamped `DEMONSTRATION ONLY — SYNTHETIC DATA — NOT AN OFFICIAL GOVERNMENT DOCUMENT`.

## 3. PDF Inventory
- `demo_assets/single_document/` (12 PDFs): `01_identity_information_aadhaar_synthetic.pdf` through `12_bank_passbook_valid_synthetic.pdf` (including multi-page `09`, incomplete `10`, and inconsistent `11`).
- `demo_assets/ocr_samples/`: `01_scanned_income_certificate.pdf` (rasterized 180 DPI scanned PDF).
- `demo_assets/grouped_documents/` & `demo_assets/welfare_schemes/`: 18 bundle/scheme PDFs across 5 folders.
- `demo_assets/invalid_samples/`: `empty_zero_byte.pdf`, `corrupted_header.pdf`.

## 4. PNG Inventory
- `demo_assets/single_document/13_identity_card_clean_scan.png` (200 DPI clean scan).
- `demo_assets/ocr_samples/02_scanned_income_certificate.png` (250 DPI clear scan).
- `demo_assets/ocr_samples/03_low_res_marksheet.png` (90 DPI + blur).
- `demo_assets/ocr_samples/04_rotated_residence_cert.png` (12° rotated).
- `demo_assets/ocr_samples/05_difficult_shadow_skew_scan.png` (-7.5° skew + shadow + blur).

## 5. Grouped-Document Bundles
- `demo_assets/grouped_documents/bundle_a_complete_ananya_das/` (6 PDFs, complete & consistent) — `PASS` (`NO_ISSUES_FOUND`, `100/100`).
- `demo_assets/grouped_documents/bundle_b_missing_doc_rohan_patra/` (4 PDFs, missing income & caste certs) — `PASS` (`NEEDS_CHECKS`, `90/100` in grouped mode; `NOT_READY`, `20/100` in welfare mode).
- `demo_assets/grouped_documents/bundle_c_conflicting_info_meera_sahoo/` (5 PDFs, DOB/name/income/percentage conflicts) — `PASS` (`NOT_READY`, `50/100` in grouped mode).

## 6. Welfare Scheme Examples
- `demo_assets/welfare_schemes/odisha_post_matric_complete/` (`odisha_post_matric`) — `PASS` (`NO_ISSUES_FOUND`, `100/100`).
- `demo_assets/welfare_schemes/subhadra_demo_snapshot/` (`odisha_subhadra_advisory`, `as_of=2024-10-15`) — `PASS` (`NEEDS_CHECKS`, `90/100`, `0` statutory FAILs).

## 7. Successful Workflows (Core QA Matrix)

| Test | Status | Observed Outcome |
|---|---|---|
| Application startup (`DocuReady.exe`) | `FIXED AND VERIFIED` | Launches cleanly after removing duplicate `corrections:record` IPC handler |
| Main window rendering (`1360x860`) | `PASS` | `horizontalOverflow: False` across all 5 checked screens |
| Dropdown options | `PASS` | Check modes, doc types, groups, and 13 schemes render cleanly |
| Single PDF upload & audit | `PASS` | `NO_ISSUES_FOUND`, `100/100` (`NATIVE_VECTOR`) |
| Single PNG upload & OCR | `PASS` | `NO_ISSUES_FOUND` / `NEEDS_CHECKS`, `LOCAL_OCR` extracts text |
| Multi-page PDF | `PASS` | 2-page PDF indexed (`NEEDS_CHECKS`, `100/100`) |
| Grouped document upload | `PASS` | All 3 bundles processed accurately |
| Missing document detection | `PASS` | Welfare mode flags `MISSING: 2` (`20/100`) |
| Conflicting information | `PASS` | Cross-doc DOB/name/income conflicts detected (`50/100`) |
| Welfare scheme selection | `FIXED AND VERIFIED` | All 13 UI scheme IDs now resolve in sidecar |
| OCR input (PDF & PNGs) | `PASS` | Scanned PDF + 4 PNG variants processed via `LOCAL_OCR` |
| Empty 0-byte PDF | `PASS` | Gracefully rejected (`REQUEST_FAILED`) |
| Corrupted PDF bytes | `PASS` | Safely handled as `UNEXTRACTED` (`NEEDS_CHECKS`, no crash) |
| Report generation (`.md` / `.json`) | `PASS` | Valid redacted outputs generated in `demo_outputs/` |
| PDF / PNG report export | `NOT IMPLEMENTED` | Desktop UI supports `.md` and `.json` only |
| Closing application | `PASS` | `docuready_sidecar.exe` exits cleanly (`SIDECAR_PROCESS_CHECK: True`) |

## 8. Failed Workflows
- None among implemented workflows after Loop 11 fixes.
- PDF/PNG report export in the desktop UI is `NOT IMPLEMENTED` (`.md` and `.json` only).

## 9. Bugs Discovered
1. **Duplicate IPC Handler (`apps/desktop/src/main/ipc.ts`):** `ipcMain.handle("corrections:record", ...)` was registered twice (lines 273 and 339), which throws a fatal duplicate-handler error in Electron.
2. **Sidecar Advisory Scheme Registry Mismatch (`sidecar/docuready_sidecar.py`):** 9 of the 13 `SUPPORTED_SCHEMES` exposed in the UI (`odisha_subhadra_advisory`, `nsp_central_sector_scholarship_advisory`, `nsap_ignoaps_advisory`, `nsap_ignwps_advisory`, `odisha_cm_kisan_kalia_advisory`, `udid_adip_advisory`, `odisha_bbsa_disability_advisory`, `pmay_gramin_advisory`, `mgnregs_livelihood_advisory`) were missing from `_resolve_scheme_config()`, causing `UNSUPPORTED_SCHEME`.

## 10. Fixes Implemented
- **`apps/desktop/src/main/ipc.ts`:** Removed the duplicate `corrections:record` registration (`FIXED AND VERIFIED`).
- **`sidecar/docuready_sidecar.py`:** Registered all 9 remaining `*_advisory` UI scheme IDs with `enforce_income_ceiling=False` and `mandatory_documents=[]` (`FIXED AND VERIFIED`).
- **`tests/test_loop11_sidecar_schemes.py`:** Added regression tests verifying all 13 UI scheme IDs resolve in sidecar, unknown IDs still fail closed, and `ipc.ts` registers `corrections:record` once.

## 11. Regression Tests Executed
- `python -m pytest tests/test_desktop_sidecar_protocol.py tests/test_loop11_sidecar_schemes.py -q --tb=short`: **28 passed, 0 failed** (1 warning).
- `npx tsc --noEmit` in `apps/desktop`: **0 errors**.
- `npm test` in `apps/desktop`: **59 passed, 0 failed, 0 skipped** (`23475.1391ms`).
- `npx vite build --config vite.renderer.config.ts` & `npm run package`: **PASS** (`DocuReady-win32-x64` rebuilt).

## 12. Screenshots Captured (`demo_evidence/screenshots/`)
- 10 live screenshots captured from `DocuReady.exe` (`01_home_screen.png` through `10_incomplete_doc_results.png`), indexed in `demo_evidence/DEMO_SCREENSHOT_INDEX.md`.

## 13. Generated Reports (`demo_outputs/`)
- 12 real application outputs (`.md` + `.json`) across `successful_validation/`, `warning_validation/`, and `failed_validation/`, indexed in `demo_outputs/DEMO_OUTPUT_MANIFEST.md`.

## 14. Remaining Limitations
- Note: Clicking `Check another packet` returns to the New Check screen while preserving previously staged files; presenters should click `Remove` (or `Clear this check`) before loading a new single-document sample.
- Desktop UI exports `.md` and `.json` only (no `.pdf`/`.png` report export).
- Prior release-level gates (`C-LIC-01`, clean-VM qualification, corpus provenance) remain open.

## 15. Final Demonstration Sequence
- Documented step-by-step (~6 minutes) in `demo_assets/README.md`.

## 16. Exact Application SHA Tested
- Working tree tested on `Smarak` (base `0c872e7fb3675ec19d3ac9aa8c8269de36f1c0fd` + Loop 11 fixes in `ipc.ts` and `docuready_sidecar.py`); final commit SHA recorded upon commit & push.
