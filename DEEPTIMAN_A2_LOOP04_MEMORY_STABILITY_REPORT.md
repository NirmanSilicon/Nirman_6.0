# DEEPTIMAN A2 — LOOP 04 REPEATED DESKEW MEMORY STABILITY REPORT

**Date:** 2026-11-29 (IST)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Starting SHA:** `4fe03e64b0d9d4d744140d7b1f89348162e789b3`  
**CI Verification SHA:** `1916f41b495f0ef3e9bd4b21633968abb0251a26`  
**Authoritative Test:** `tests/test_loop04_deskew_reliability.py::test_memory_stability_across_repeated_deskew_ingestion` (`< 50.0 MB` threshold preserved)

---

## 1. Original A2 Requirement & Actual Coverage Scope

- **Charter Requirement:** Verify Loop 04 repeated deskew memory stability strictly below `50 MB`.
- **What `test_memory_stability_across_repeated_deskew_ingestion` Actually Covers:**
  - Creates a `1600 x 2200` synthetic RGB image, draws 25 text rows, rotates by `7.0°`, closes the original image, runs a warmup (`estimate_skew_angle` + `deskew_image`), and executes 10 repeated deskew cycles with periodic `gc.collect()` and RSS measurement (`rss_growth < 50.0 MB`).
  - **Scope Distinction:** This test exercises **in-memory Pillow/NumPy deskew cycles**, NOT `DocumentExtractor.extract_document()`. Full repeated PDF/OCR/deskew document ingestion is separately covered and verified by **A1** (`tests/test_loop03_skew_recovery.py::test_repeated_deskew_memory_stability`, `< 10.0 MB`), and end-to-end skewed packet audit integrity is covered by `test_end_to_end_audit_integrity_under_skew` in `tests/test_loop04_deskew_reliability.py`.

---

## 2. Baseline, Probe & Python/Native Memory Observations

- **Environment:** `Windows-11-10.0.26300-SP0`, Python `3.14.7`, Pillow `13.0.0`, NumPy `2.5.5`, PyMuPDF `2.1` (local Tesseract unavailable in `PATH`; CI runs with Tesseract `eng`, `ori`, `hin`).
- **Baseline Reproduction (`python -m pytest -p no:cacheprovider tests/test_loop04_deskew_reliability.py::test_memory_stability_across_repeated_deskew_ingestion -v -s --tb=short`):** **`1 passed in 3.30s`** (exit `0`).
- **Instrumentation Probe (separate diagnostic probe, not a pytest substitute):**
  - Baseline RSS: `65.859 MB`
  - 10-Cycle RSS: `[65.809, 65.812, 65.809, 65.812, 65.809, 65.812, 65.809, 65.812, 65.809, 65.812]` MB
  - Final RSS: `65.812 MB` (**`-0.047 MB`** net growth)
- **Root-Cause & Code Findings:** `deskew.py` already closes `thumb`, `rot_pil`, and `bin_pil` in `try/finally` blocks, and `test_memory_stability_across_repeated_deskew_ingestion` closes each distinct `d_img`. No leak-indicative RSS growth was observed in the tested workload. This observation does not rule out leaks under workloads or execution paths outside this test's coverage. **No production code modification was required**.

---

## 3. Ten Independent Fresh-Process Pytest Executions

Command: `python -m pytest -p no:cacheprovider tests/test_loop04_deskew_reliability.py::test_memory_stability_across_repeated_deskew_ingestion -q --tb=short`

| Run | Exit | Wall Duration | Pytest Reported Duration | Result |
|---:|---:|---:|---:|---|
| 1 | 0 | 4.17s | 3.16s | `1 passed` (`< 50.0 MB`) |
| 2 | 0 | 4.10s | 3.10s | `1 passed` (`< 50.0 MB`) |
| 3 | 0 | 4.29s | 3.25s | `1 passed` (`< 50.0 MB`) |
| 4 | 0 | 4.41s | 3.34s | `1 passed` (`< 50.0 MB`) |
| 5 | 0 | 4.22s | 3.11s | `1 passed` (`< 50.0 MB`) |
| 6 | 0 | 4.21s | 3.15s | `1 passed` (`< 50.0 MB`) |
| 7 | 0 | 4.28s | 3.25s | `1 passed` (`< 50.0 MB`) |
| 8 | 0 | 4.16s | 3.15s | `1 passed` (`< 50.0 MB`) |
| 9 | 0 | 4.22s | 3.17s | `1 passed` (`< 50.0 MB`) |
| 10 | 0 | 4.53s | 3.32s | `1 passed` (`< 50.0 MB`) |

---

## 4. Regression & CI Evidence

- **Full Loop 04 Suite (`python -m pytest -p no:cacheprovider tests/test_loop04_deskew_reliability.py -q --tb=short`):** **`7 passed in 8.70s`** (exit `0`).
- **A1 Regression Check (`tests/test_loop03_skew_recovery.py::test_repeated_deskew_memory_stability`):** **`1 passed in 14.55s`** (exit `0`).
- **CI Integration (`.github/workflows/deeptiman-fast-ci.yml`):** Added targeted node `tests/test_loop04_deskew_reliability.py::test_memory_stability_across_repeated_deskew_ingestion` to Tier 1 Python regressions.
- **Fast Engineering CI Run [`46182273719`](https://github.com/Smarak-padhi/Nirman_6.0/actions/runs/46182273719) (`1916f41b495f0ef3e9bd4b21633968abb0251a26`):** Python Tier 1 regression suite (incl. A1 + A2), `npm ci`, `npm run lint:types`, and `npm run test:fast` all passed (`success`).

---

## 5. A2 Status & Protected Ownership

- **A2 Status:** **`VERIFIED`** for its chartered repeated in-memory deskew stability test (`< 50.0 MB` preserved, 10/10 independent pytest runs passed, `7/7` Loop 04 passed, Windows CI `46182273719` passed), with explicit documentation that PDF/OCR ingestion memory is covered by A1 (`VERIFIED`).
- **Protected Ownership Verification:** `src/docuready/normalize/field_utils.py` (untracked, SHA-256 `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855`), `week2/validation-engine-migration`, `origin/algoryxz`, `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`, `eval/`, `synthetic_data/`, `LICENSING_DECISION.md`, and `PRIVACY_NETWORK_AUDIT.md` remain untouched.
