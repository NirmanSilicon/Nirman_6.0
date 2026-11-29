# DocuReady × NIRMAN 6.0 — Loop 3 Test Report

**Repository:** `C:\Users\smara\Desktop\Nirman_6.0` (`Smarak`)  
**Scope:** Post-final-edit verification across Python backend, sidecar, and Electron Desktop frontend.

## 1. Python Full Suite (`python -m pytest -q --tb=short`)

- **Command:** `cd C:\Users\smara\Desktop\Nirman_6.0; python -m pytest -q --tb=short`
- **Observed Result:** **1,098 passed, 16 skipped, 3 failed**, 3 warnings in 224.70s (`0:03:44`).
- **Failed Tests (3 — Expected Unbuilt Packaging Checks Only):**
  1. `tests/test_loop09_release_integrity.py::test_packaged_application_directory_and_asar_integrity` (`apps/desktop/out/DocuReady-win32-x64` missing)
  2. `tests/test_loop09_release_integrity.py::test_packaged_sidecar_and_ocr_runtime_integrity` (`apps/desktop/out/DocuReady-win32-x64/resources/docuready_sidecar/docuready_sidecar.exe` missing)
  3. `tests/test_loop10_demo_reliability.py::test_release_deliverables_presence_and_integrity` (`apps/desktop/out/DocuReady-win32-x64/DocuReady.exe` missing)
- **Zero failures** across all domain, ingest, normalization, rules, governance, evidence, reporting, security, clock-determinism, and evaluation tests.

## 2. Focused Loop 3 Python Verification

- `tests/test_scheme_governance.py` + `tests/test_match_grades_clock.py`: **32 passed** (including `date.today()` removal fix in `governance.py`).
- `tests/test_packet_workspace.py`: **19 passed**.
- `tests/test_readiness_report.py`: **14 passed**.
- `tests/test_indic_eval.py`: **9 passed**.

## 3. Desktop TypeScript & Test Suite

- **Command:** `cd C:\Users\smara\Desktop\Nirman_6.0\apps\desktop; npx tsc --noEmit; npm test`
- **Typecheck (`npx tsc --noEmit`):** Exited `0` (0 errors).
- **Unit & Integration Tests (`npm test`):** **52 passed, 0 failed, 0 skipped** across 4 suites in `19270.3018ms`.
  - Includes 9 new tests in `tests/evidenceExplorer.test.ts` covering provenance gating, separated OCR/rule/human-correction rendering, multi-evidence pagination, and finding navigation.
  - Note: Packaged binary test logged `"Packaged binary not found at C:\Users\smara\Desktop\Nirman_6.0\sidecar\dist\docuready_sidecar\docuready_sidecar.exe - skipping packaged binary test"` and passed its graceful skip guard.
