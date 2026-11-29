# DocuReady × NIRMAN 6.0 — Loop 2 Test Report

## 1. Python Full Suite (`python -m pytest -q --tb=short` in `C:\Users\smara\Desktop\Nirman_6.0`)
- **Result:** **1,013 passed**, **16 skipped**, **3 failed** (`220.28s`).
- **3 Remaining Failures (Packaging-Artifact Dependent Only):**
  1. `tests/test_loop09_release_integrity.py::test_packaged_application_directory_and_asar_integrity` (`apps/desktop/out/DocuReady-win32-x64` not yet built in `Nirman_6.0`).
  2. `tests/test_loop09_release_integrity.py::test_packaged_sidecar_and_ocr_runtime_integrity` (same).
  3. `tests/test_loop10_demo_reliability.py::test_release_deliverables_presence_and_integrity` (same).
- **Non-Packaging Python Tests:** **100% passing (1,013/1,013 non-skipped, non-packaging assertions)**, including:
  - `test_tesseract_discovery.py` + `test_eval_harness_v2.py`: **12 passed** (recovered by restoring `src/docuready/ingest/tesseract_discovery.py` and `src/docuready/evidence/calibrator.py` from `14c6d77`).
  - `test_human_corrections.py`: **5 passed**.
  - `test_batch_intake_zip_security.py`: **38 passed**.
  - `test_readiness_report.py`: **8 passed**.
  - `test_quality_and_expiry.py`: **25 passed**.
  - `test_check_modes_b1_b7.py` + `test_backend_intelligence_b1_b7.py`: **12 passed**.

## 2. Desktop Typecheck & Test Suite (`apps/desktop`)
- **`npm run lint:types` (`tsc --noEmit`):** **Passed** (0 errors).
- **`npm test` (`node --experimental-strip-types --test`):** **38 passed**, 0 failed (`18.72s`).
