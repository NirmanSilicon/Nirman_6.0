# DOCUREADY INTEGRATION PROVENANCE

**Import Timestamp (IST):** 2026-11-28 20:14–20:16 IST (UTC+5:30)  
**Performed By:** Antigravity (for Deeptiman — Lane A: Engineering)

---

## 1. Source Repository & Snapshot Selection

| Field | Value |
|---|---|
| **Source Repository URL** | `https://github.com/Algoryxz/DocuReady.git` |
| **Source Checkout Location** | `C:\Users\AYUSH\OneDrive\Desktop\DocuReady` |
| **Source Branch** | `fix/loop03-memory-test-validity` |
| **Canonical Source `origin/main` SHA** | `f85e46a05c3bdb4895773fc82793c82e24cf5908` (Merge PR #101) |
| **Selected Source SHA** | `9f57bb877e2fd6f76a16e30ca061fe375721027b` |
| **Selected Commit Message & Date** | `test(loop03): enforce fixture, extraction, and deskew-path validity and reconcile 2.0 status` (`Sat Nov 28 19:36:27 2026 +0530`, Deeptiman Parida) |
| **Additional Local Commit Included?** | **Yes** (`9f57bb8`, 1 commit ahead of `origin/main`) |
| **Reason for Source-SHA Decision** | Verified via `git diff f85e46a..9f57bb8`: touches only `tests/test_loop03_skew_recovery.py` and `docs/07-DOCUREADY-2.0/STATUS.md`; strengthens Loop 03 fixture/extraction/deskew-path assertions without weakening the `< 10.0` MB RSS growth threshold, and contains no unrelated work or sensitive data. |
| **Source Git History Preserved?** | **No (intentionally excluded).** This is a clean tracked-file snapshot import via `git archive` into a separate repository; provenance is recorded explicitly here. |

---

## 2. Destination Repository & Import Counts

| Field | Value |
|---|---|
| **Destination Repository** | `https://github.com/Smarak-padhi/Nirman_6.0.git` (`C:\Users\AYUSH\OneDrive\Desktop\Nirman`) |
| **Destination Branch** | `Deeptiman` |
| **Destination Starting SHA** | `06c65b4ad83a4aa250711d3e85d842264c29bb1e` (`origin/algoryxz`) |
| **Temporary Export Path** | `%TEMP%\docuready_export_9f57bb8` (via `git archive --format=tar`, cleaned up after verification) |
| **Source Manifest File Count** | `3063` tracked files (`git ls-tree -r --name-only 9f57bb8`) |
| **Destination Imported Source File Count** | `3062` copied verbatim (`3061` staged initially + `sidecar/docuready_sidecar.spec` restored via `git add -f` due to `*.spec` in `.gitignore`) + `1` merged (`.gitignore`) = `3063` |
| **SHA-256 / Content Verification Result** | **PASS** — `0` SHA-256 mismatches on disk across all `3062` copied files (`11` JSON/MD/TXT files had Git blob SHA-1 differences solely due to Windows `core.autocrlf` CRLF→LF normalization; `0` non-CRLF content diffs). |

---

## 3. Exclusions

The following untracked/generated/sensitive paths from `C:\Users\AYUSH\OneDrive\Desktop\DocuReady` were **excluded** by using `git archive` on `9f57bb8`:
- `.git/` (source Git metadata — Nirman's `.git/` preserved)
- `.venv/` (local Python virtual environment)
- `apps/desktop/node_modules/` (Node dependencies)
- `__pycache__/`, `.pytest_cache/` (bytecode and test caches)
- `build/`, `dist/`, `out/`, `release/`, `.vite/` (build/packaging outputs)
- `.env`, `.streamlit/secrets.toml`, `*.log` (secrets and logs)
- Local profiling/scratch scripts (`memory_profile_loop03.py`, `memory_profile_loop04.py`)
- Other unapproved untracked checkout notes (`INTERFACE_CONTRACTS.md`, `VALIDATION_ENGINE_MIGRATION_DESIGN.md`, `WEEK_1_EXECUTION_REPORT.md`)

---

## 4. Path Collisions & `.gitignore` Merge

- **Path Collisions:** Only `.gitignore` collided (`SAME_CONTENT=False`).
- **`.gitignore` Merge Details:** Preserved Nirman's `origin/algoryxz` rules (`branchcreation.sh`, `.env`) and appended DocuReady 2.0's `.gitignore` rules with clear section header comments identifying each origin.
- **Destination-Only Files Preserved Unchanged:**
  - `algoryxz.txt`
  - `DEEPTIMAN_REPOSITORY_BASELINE.md`
  - `DEEPTIMAN_PROJECT_SCOPE.md`
  - `DEEPTIMAN_DOCUREADY_INTEGRATION_ASSESSMENT.md`

---

## 5. Files Preserved Outside the Canonical Tracked Snapshot

- `LANE_A_BASELINE_REPORT.md`: Preserved unchanged from `C:\Users\AYUSH\OneDrive\Desktop\DocuReady\LANE_A_BASELINE_REPORT.md` as a **local Lane A baseline evidence document** (not part of the tracked `9f57bb8` snapshot; no sensitive data).
  - **SHA-256:** `098FFAE73BAA50BE6209969DA943524D760A4FF7D2F47A6FB0C5358ED5FA7FEA` (verified exact match).

---

## 6. `Smarak` Branch Consolidation Provenance (2026-11-29T05:10 IST)
- **Destination:** `https://github.com/Smarak-padhi/Nirman_6.0.git`, branch `Smarak` (from `dc26fa7669c5076bb6cd09ba56e08845636bb3a1`).
- **Reconciled Sources:**
  - `Nirman_6.0:algoryxz` (`abc95e3bcd089ab37adfbc52ddd0611e54efff47`)
  - `Algoryxz/DocuReady` `main` (`8a4caac54e258c2bbf7170759da154cbcad4e174`)
  - `Algoryxz/DocuReady` PR #103 (`87e88562ebd0be6025467910debbaba80f0c8a01`, packaged `0a69d75a2a6e10e9cd087e032f9d2f6d677bb2e1`)
  - `Algoryxz/DocuReady` PR #104 (`f96259104663b2e1a124125f65e137e693ea3407`)
- **Migration Manifest:** See `DOCUREADY_SOURCE_TO_NIRMAN_MIGRATION_MANIFEST.md` and `DOCUREADY_NIRMAN_MIGRATION_REPORT.md`.
