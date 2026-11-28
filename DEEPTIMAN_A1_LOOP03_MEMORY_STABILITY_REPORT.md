# DEEPTIMAN A1 — LOOP 03 REPEATED DESKEW MEMORY STABILITY REPORT

**Date:** 2026-11-29 (IST)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Starting SHA:** `56e22d3195b08c7f8bb6488ae2b84b83fa4d61c9`  
**CI Verification SHA:** `d5d6aca71359310180260f230b48d7cc9854edb8`  
**Authoritative Test:** `tests/test_loop03_skew_recovery.py::test_repeated_deskew_memory_stability` (`< 10.0 MB` threshold preserved)

---

## 1. Baseline & Environment Measurements

- **OS:** `Windows-11-10.0.26300-SP0`
- **Python:** `3.14.7` (`.venv`), **Pillow:** `13.0.0`, **NumPy:** `2.5.5`, **PyMuPDF:** `2.1`
- **Local Tesseract:** Unavailable in local `PATH` (`TesseractNotFoundError`); authoritative Tesseract-equipped verification executed in Windows CI (`eng`, `ori`, `hin`).
- **Baseline Reproduction Command:**
  `python -m pytest -p no:cacheprovider tests/test_loop03_skew_recovery.py::test_repeated_deskew_memory_stability -v -s --tb=short`
  - **Result:** **`1 passed in 15.55s`** (exit `0`). Both `estimate_skew_angle` and `deskew_image` ran `>= 8` times across 2 warmup + 6 measured extractions.

---

## 2. Root-Cause & Python / Native Memory Distinction

Code inspection of `src/docuready/ingest/deskew.py`, `src/docuready/ingest/extractor.py`, and `src/docuready/ingest/adaptive_ocr.py` confirmed that the earlier Loop 03 memory stabilization (PR #100 `c3d48ab`/`bf045e2` + `9f57bb8`) is intact in Nirman:
- **Pillow Image Lifecycle:** `thumb.close()` (`deskew.py:36`), `with bin_pil.rotate(...) as rot_pil:` (`deskew.py:64,136`), `bin_pil.close()` (`deskew.py:144`), `if deskewed_img is not img: deskewed_img.close()` (`extractor.py:386-387`), `small_img.close()` (`extractor.py:419`), `rotated_img.close()` (`extractor.py:449`), and `img.close()` (`extractor.py:462`) are all closed in `try/finally` blocks.
- **PyMuPDF & Native Buffers:** `pix = None` immediately after direct RGB buffer construction (`extractor.py:352`), `doc.close()` / `backend_doc.close()` (`extractor.py:768,773`), and `pymupdf.TOOLS.store_shrink(100)` (`extractor.py:777`) reliably release native MuPDF allocations.
- **Python vs. Native Memory:** Observed steady-state RSS growth across 6 measured cycles is only **`0.184–0.320 MB`** (expected bounded allocator / Python heap jitter), confirming zero cumulative Python or native memory leak. No `deskew.py` or `extractor.py` code modification was needed.

---

## 3. Ten Consecutive Independent Executions

Each run executed the exact subprocess probe logic (`2` warmup + `6` measured `DocumentExtractor.extract_document` cycles on `smp_21_rotated_5deg.pdf`, `gc.collect()` before each RSS sample, `< 10.0 MB` threshold):

| Run | Initial RSS | Final RSS | Growth | Result |
|---:|---:|---:|---:|---|
| 1 | 120.203 MB | 120.523 MB | 0.320 MB | PASS (`< 10.0 MB`) |
| 2 | 120.270 MB | 120.512 MB | 0.242 MB | PASS (`< 10.0 MB`) |
| 3 | 120.172 MB | 120.406 MB | 0.234 MB | PASS (`< 10.0 MB`) |
| 4 | 120.191 MB | 120.375 MB | 0.184 MB | PASS (`< 10.0 MB`) |
| 5 | 120.023 MB | 120.266 MB | 0.243 MB | PASS (`< 10.0 MB`) |
| 6 | 120.094 MB | 120.332 MB | 0.238 MB | PASS (`< 10.0 MB`) |
| 7 | 120.219 MB | 120.410 MB | 0.191 MB | PASS (`< 10.0 MB`) |
| 8 | 120.129 MB | 120.371 MB | 0.242 MB | PASS (`< 10.0 MB`) |
| 9 | 120.363 MB | 120.609 MB | 0.246 MB | PASS (`< 10.0 MB`) |
| 10 | 120.164 MB | 120.391 MB | 0.227 MB | PASS (`< 10.0 MB`) |

---

## 4. Regression & CI Evidence

- **Local Loop 03 Full File (`python -m pytest -p no:cacheprovider tests/test_loop03_skew_recovery.py -q --tb=short`):** **`6 passed in 18.59s`** (exit `0`).
- **Local Extractor / PDF / Tesseract Discovery (`python -m pytest -p no:cacheprovider tests/test_extractor.py tests/test_pdf_backend.py tests/test_tesseract_discovery.py -q --tb=short`):** **`29 passed in 3.30s`** (exit `0`).
- **CI Integration (`.github/workflows/deeptiman-fast-ci.yml`):** Added `tests/test_loop03_skew_recovery.py` to the Tier 1 Python regression suite so A1 executes in the Tesseract-equipped (`eng`, `ori`, `hin`) Windows 2022 CI environment.
- **Fast Engineering CI Run [`46181356170`](https://github.com/Smarak-padhi/Nirman_6.0/actions/runs/46181356170) (`d5d6aca71359310180260f230b48d7cc9854edb8`):** **`completed` / `success`** in **`2m 23s`** (`19:28:36Z`–`19:30:59Z`), confirming both live Tesseract OCR skew recovery and `< 10.0 MB` memory stability on Windows 2022 / Python 3.12.

---

## 5. Status, Next Dependency & Protected Ownership

- **A1 Status:** **`VERIFIED`** (10/10 local consecutive runs `0.184–0.320 MB < 10.0 MB` + Windows CI run `46181356170` `success`).
- **A2 Next Dependency:** Loop 04 repeated deskew ingestion memory stability (`< 50 MB`) in Nirman (`IMPLEMENTED — NOT VERIFIED`).
- **Protected Ownership Verification:** `src/docuready/normalize/field_utils.py` (untracked, SHA-256 `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855`), `week2/validation-engine-migration`, `origin/algoryxz`, `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`, `eval/`, `synthetic_data/`, `LICENSING_DECISION.md`, and `PRIVACY_NETWORK_AUDIT.md` remain untouched.
