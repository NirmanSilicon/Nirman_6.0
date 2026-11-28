# DEEPTIMAN POST-IMPORT AUDIT — DOCUREADY 2.0 (NIRMAN 6.0)

**Audit Date:** 2026-11-28 (IST)  
**Auditor:** Antigravity (for Deeptiman — Lane A: Engineering)

---

## 1. Destination & Source Git Verification

### Destination (`C:\Users\AYUSH\OneDrive\Desktop\Nirman`)
- **Current Branch:** `Deeptiman` (tracking `origin/Deeptiman`)
- **Pre-Audit HEAD SHA:** `f34767de9df5360467693654916e121efaf589d2` (`feat: import DocuReady 2.0 baseline for Nirman Lane A`)
- **`origin/Deeptiman`:** `f34767de9df5360467693654916e121efaf589d2` (matches HEAD)
- **`origin/algoryxz`:** `06c65b4ad83a4aa250711d3e85d842264c29bb1e` (unchanged)
- **Working Tree (Pre-Audit):** Clean (`## Deeptiman...origin/Deeptiman`), except `sidecar/docuready_sidecar.spec` was present on disk as ignored (`!!`) due to `*.spec` in `.gitignore`.
- **Safety:** No PR, merge, force-push, or shared-branch modification occurred.

### Source (`C:\Users\AYUSH\OneDrive\Desktop\DocuReady`)
- **Current Branch:** `fix/loop03-memory-test-validity`
- **HEAD SHA:** `9f57bb877e2fd6f76a16e30ca061fe375721027b`
- **Working Tree:** Unchanged (only the pre-existing untracked local files: `INTERFACE_CONTRACTS.md`, `LANE_A_BASELINE_REPORT.md`, `VALIDATION_ENGINE_MIGRATION_DESIGN.md`, `WEEK_1_EXECUTION_REPORT.md`, `memory_profile_loop03.py`, `memory_profile_loop04.py`).

---

## 2. Exact Deleted Path & Disposition

- **Commit `f34767d` stat:** `3067 files changed, 513021 insertions(+), 1 deletion(-)`
- **Exact path with 1 deletion:** `.gitignore` (`89 1 .gitignore`)
- **Cause:** In `06c65b4`, `.gitignore` had 2 lines (`branchcreation.sh` and `.env` without a trailing newline). Merging DocuReady's `.gitignore` rewrote `.env` with a trailing newline (`-.env\ No newline at end of file` → `+.env`) and appended DocuReady's ignore rules.
- **Disposition:** **Intentional and safe.** Zero ignore rules or metadata were lost.

---

## 3. Detailed Findings for the Three Reported Exclusions

| File | Tracked at `9f57bb8`? | In `git archive`? | In Nirman? | Purpose & Ownership | Disposition |
|---|---|---|---|---|---|
| `INTERFACE_CONTRACTS.md` | No (`False`) | No | No | Untracked local draft (`bf045e2`, "For Lane B & C Coordination") | Correctly excluded from `9f57bb8` snapshot; formal Lane A interface contracts belong in A8 work. |
| `VALIDATION_ENGINE_MIGRATION_DESIGN.md` | No (`False`) | No | No | Untracked local draft (`bf045e2`) | Correctly excluded from `9f57bb8` snapshot; reference draft for A4. |
| `WEEK_1_EXECUTION_REPORT.md` | No (`False`) | No | No | Untracked local Cline execution report (`bf045e2`) | Correctly excluded (local agent report, not canonical source). |

---

## 4. Source-to-Destination Manifest Comparison & 5. SHA-256 / Hash Verification

Comparing `git ls-tree -r 9f57bb8` (DocuReady) against `git ls-tree -r f34767d` (Nirman):
- **Tracked paths at source SHA `9f57bb8`:** `3063`
- **Paths exported via `git archive`:** `3063`
- **Paths copied verbatim on disk (SHA-256 verified):** `3062` (`0` SHA-256 mismatches)
- **Merged paths:** `1` (`.gitignore`)
- **Git blob SHA-1 differences (`f34767d` vs `9f57bb8`):** `11` files (`tests/golden/legacy_v0/GOLDEN_BASELINE.json`, `GOLDEN_BASELINE_HASHES.txt`, `docs/demo-runbook.md`, and 8 files in `eval/t4_2_indic_ocr/v1.0.0/`). Verified `0` non-CRLF content differences (`NON_CRLF_DIFFS: 0`) — caused solely by Windows `core.autocrlf` CRLF→LF normalization on commit.
- **Missing tracked path in `f34767d`:** `1` — `sidecar/docuready_sidecar.spec`. It **was** copied verbatim to disk with matching SHA-256, but `git add` skipped it because `.gitignore` contains `*.spec`. **Restored via `git add -f sidecar/docuready_sidecar.spec`.**
- **Destination-only tracked files (`6`):** `algoryxz.txt`, `DEEPTIMAN_REPOSITORY_BASELINE.md`, `DEEPTIMAN_PROJECT_SCOPE.md`, `DEEPTIMAN_DOCUREADY_INTEGRATION_ASSESSMENT.md`, `DOCUREADY_INTEGRATION_PROVENANCE.md`, `LANE_A_BASELINE_REPORT.md` (plus this audit report `DEEPTIMAN_POST_IMPORT_AUDIT.md` = `7`).

---

## 6. Final File & Path Counts (Post-Correction)

- **Source tracked (`9f57bb8`):** `3063`
- **Nirman tracked after `git add -f sidecar/docuready_sidecar.spec` + audit report:** `3070` (`3063` DocuReady tracked including merged `.gitignore` + `7` Nirman/Deeptiman docs & evidence).
- **Excluded untracked/generated artifacts:** `.git/`, `.venv/`, `node_modules/`, `__pycache__/`, `.pytest_cache/`, `build/`, `dist/`, `out/`, `release/`, `.vite/`, `.env`, `.streamlit/secrets.toml`, `*.log`, `memory_profile_loop03.py`, `memory_profile_loop04.py`, and the 3 untracked draft reports.

---

## 7. Loop 41 Isolated Comparison Results

**Test:** `tests/test_loop41_inprocess_reliability.py::test_inprocess_probe_fallback_parity_and_unavailable`  
**Command:** `pytest -p no:cacheprovider tests/test_loop41_inprocess_reliability.py::test_inprocess_probe_fallback_parity_and_unavailable -vv --tb=short`  
**Python / OS:** Python `3.14.7`, `win32` (`C:\Users\AYUSH\OneDrive\Desktop\DocuReady\.venv\Scripts\python.exe`), `PYTHONDONTWRITEBYTECODE=1`

| Workspace | CWD | `PYTHONPATH` | Exit Code | Result |
|---|---|---|---|---|
| **Nirman** | `C:\Users\AYUSH\OneDrive\Desktop\Nirman` | `C:\Users\AYUSH\OneDrive\Desktop\Nirman\src` | `1` | `FAILED`: `assert '' == 'No: DL-REV-2026-9812\nse: 1/08/2026\nett that Rohit Verma Son of Shri Ramesh Verma'` |
| **DocuReady** | `C:\Users\AYUSH\OneDrive\Desktop\DocuReady` | `C:\Users\AYUSH\OneDrive\Desktop\DocuReady\src` | `1` | `FAILED` (identical output and log) |

---

## 8. Root Cause for Loop 41 Failure

- **Captured log in both workspaces:**
  `WARNING docuready.ingest.adaptive_ocr:adaptive_ocr.py:127 In-process Tesseract models incomplete (missing_traineddata: missing=['hin', 'ori'], tessdata_dir=C:\Program Files\Tesseract-OCR\tessdata)`
- **Root Cause:** **Missing local Tesseract language packs (`hin.traineddata`, `ori.traineddata`)**, NOT an import defect or Nirman regression. `_PROBE_ENGINE` (`_InProcessScriptProbe`) intentionally refuses to run as English-only when `hin` or `ori` is missing (returning `None` → `in_txt == ""`), whereas the `pytesseract.image_to_string(..., lang="eng+hin+ori")` fallback on line 53 still extracted English text from `DOC_CTRL_01_ENGLISH_CERTIFICATE.png` using `eng.traineddata`.

---

## 9. Multilingual OCR Environment Findings

- **Local `C:\Program Files\Tesseract-OCR\tessdata\`:** Contains only `eng.traineddata` (`4,113,088` bytes) and `osd.traineddata` (`10,562,727` bytes). `hin.traineddata` and `ori.traineddata` are **absent**.
- **Classification:** Missing local test/system dependency (CI installs `eng`, `ori`, `hin` via `apt-get`/`choco`); **not** an application defect.
- **Affected Tests (14 total failures in full run):**
  - 3 direct multilingual discovery/OCR tests: `tests/test_loop14_multilingual_ocr.py` (`test_tesseract_multilingual_language_packs_discovered`, `test_hindi_devanagari_ocr_extraction`, `test_odia_ocr_extraction`).
  - 10 adaptive OCR routing/region tests requiring `hin`/`ori` probe/OCR: `test_loop15_region_aware_ocr.py::test_ocr_page_by_regions_bilingual_two_column`, `test_loop16_adaptive_ocr.py` (5 tests), `test_loop17_adaptive_efficiency.py::test_direct_two_column_dual_pass`, `test_loop44_upper_band.py::TestStrategyDThreshold::test_raster_odia_header_latin_id_blank_bottom_routes_multilingual`, `test_loop46_indic_header_latin_body.py` (2 tests).
  - 1 in-process probe parity test: `test_loop41_inprocess_reliability.py::test_inprocess_probe_fallback_parity_and_unavailable` (same root cause).

---

## 10. Corrected Lane A (A1–A8) Status

| WP | Responsibility | Impl Status | Local Evidence | Upstream CI Evidence | Acceptance |
|---|---|---|---|---|---|
| **A1** | Loop 03 memory stability (< 10 MB) | `IN PROGRESS` | `test_loop03_skew_recovery.py` passed in Nirman run | PR #100 (`c3d48ab`/`bf045e2`) green on Python 3.11–3.14; `9f57bb8` strengthens validity | Pending |
| **A2** | Loop 04 memory stability (< 50 MB) | `IMPLEMENTED — NOT VERIFIED` | `test_loop04_deskew_reliability.py` passed in Nirman run | PR #100 (`c3d48ab`/`bf045e2`) green | Pending |
| **A3** | CI reproducibility & Python 3.11–3.14 | `VERIFIED` (upstream) / `OPEN` (Nirman) | `986 passed, 14 failed (missing hin/ori), 22 skipped` | `CI Tests` (`46151091128`) & `Windows qualification` (`46151091118`) green on `bf045e2` | Pending |
| **A4** | Production `PackExecutionEngine` integration | `IMPLEMENTED — NOT VERIFIED` | `AuditPipeline` still defaults to legacy `DocuReadyValidator` unless `--ocr-pack` is supplied | Unit/pack tests pass | Pending |
| **A5** | Document slots & validation | `IN PROGRESS` | Preserves `odisha.subhadra` `ration_card` optional-status restriction; `slot_validator.py` vs engine divergence & UI checklist pending | Backend slot tests pass | Pending |
| **A6** | Complete applicant workflow | `OPEN` | Backend `AuditPipeline` exists; `ApplicantSession`, `correct_field()`, per-slot badges, & ephemeral notes missing in UI/IPC/sidecar | — | Pending |
| **A7** | Replacement, revalidation, re-audit & reporting | `IN PROGRESS` | `replace_document_and_reaudit()` & `redact.py`/`exporter.py` exist; replacement chain/`SUPERSEDED`/UI/IPC/`exporter.py:110` redaction gap/DTO sync pending | Backend replacement tests pass | Pending |
| **A8** | Architecture docs & interface contracts | `IN PROGRESS` | `docs/07-DOCUREADY-2.0/` & 1000+ tests exist; formal interface contracts for Akriti & Smarak & E2E tests pending | — | Pending |

*(Note: Smarak owns security/licensing acceptance; Akriti owns evaluation scoring acceptance.)*

---

## 11. Corrective Changes & Commit

- Restored missing tracked file `sidecar/docuready_sidecar.spec` via `git add -f sidecar/docuready_sidecar.spec`.
- Updated `DOCUREADY_INTEGRATION_PROVENANCE.md` with exact restoration and CRLF-normalization details.
- Added this audit report `DEEPTIMAN_POST_IMPORT_AUDIT.md`.

---

## 12. Git & Ownership Confirmation

- Original `C:\Users\AYUSH\OneDrive\Desktop\DocuReady` checkout remains untouched at `9f57bb877e2fd6f76a16e30ca061fe375721027b`.
- `origin/algoryxz` (`06c65b4ad83a4aa250711d3e85d842264c29bb1e`) and `main` were not modified; no PR or merge was performed.

---

## Recommended First Lane A Implementation Task

**Work Package A4 — Make `PackExecutionEngine` the default execution path in `AuditPipeline`** (with backward-compatible legacy fallback flag and clean `rules.engine` → `rules.validator` decoupling), because A5 (document slots), A6 (applicant workflow), and A7 (replacement/re-audit/reporting) all depend on `AuditPipeline` running the production `PackExecutionEngine` by default.
