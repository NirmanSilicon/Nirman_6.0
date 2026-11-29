# NIRMAN 6.0 — Loop 4 CI & Regression Report

**Integration Branch:** `integration/final-release-stabilization` (`23172c156e940c30e332a360c731242edc7e2df6`, code at `e56a1bf`)

## 1. Remote GitHub Actions CI Status

- **Checked Workflows:** `.github/workflows/deeptiman-fast-ci.yml`, `.github/workflows/windows-release-qualification.yml`, `.github/workflows/tests.yml`.
- **Auth Status (`gh auth status`):** Authenticated as `Smarak-padhi` (`repo`, `workflow`, `read:org`).
- **Dispatch Result:** **UNAVAILABLE / BLOCKED** (`HTTP 422: Actions has been disabled for this repository` on `Smarak-padhi/Nirman_6.0`).
- **Conclusion:** Remote CI cannot execute on the `Smarak-padhi/Nirman_6.0` fork until Actions are enabled or the PR is evaluated on `NirmanSilicon/Nirman_6.0`.

## 2. Local Verification Summary

- **Python Test Inventory (`python -m pytest --collect-only -q`):** `1,184 tests collected in 2.67s`.
- **Desktop TypeScript (`npx tsc --noEmit` at `e56a1bf`):** **PASS** (`0` errors).
- **Desktop Production Package (`npm run package` at `e56a1bf`):** **PASS** (exited `0`).
- **Desktop Test Suite (`npm test` at `e56a1bf`):** **PASS** — **59 passed, 0 failed, 0 skipped** (`32684.826ms`).
- **Focused Python Regression (11 suites, `tests/test_backend_intelligence_b1_b7.py`, `test_subhadra_pack.py`, `test_primitives.py`, `test_check_modes_b1_b7.py`, `test_packet_workspace.py`, `test_scheme_governance.py`, `test_readiness_report.py`, `test_indic_eval.py`, `test_human_corrections.py`, `test_match_grades_clock.py`, `test_batch_intake_zip_security.py`):** **PASS** — **191 passed**, 3 warnings (`5.70s`).
- **Full Python Suite (`python -m pytest -q --tb=short`):** **NOT RUN** post-`e56a1bf` (previous run was cancelled at user request).
