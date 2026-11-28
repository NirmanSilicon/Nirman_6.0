# DEEPTIMAN A3 — CI REPRODUCIBILITY & SUPPORTED PYTHON-VERSION REPORT

**Date:** 2026-11-29 (IST)  
**Repository:** `https://github.com/Smarak-padhi/Nirman_6.0.git`  
**Branch:** `Deeptiman`  
**Starting SHA:** `55f39e3aa201e27012ca2eb33ab64a769446c681`  
**Matrix Trigger Commit:** `139b09b66b0929276da6f71c82e8a4796130c7eb` (`ci: verify supported Python matrix on Deeptiman`)  
**Authoritative CI Run:** [`46182942788`](https://github.com/Smarak-padhi/Nirman_6.0/actions/runs/46182942788) (`CI Tests`)

---

## 1. Original A3 Requirement & Declared Support

- `pyproject.toml` declares `requires-python = ">=3.11,<3.15"` and classifiers for Python `3.11`, `3.12`, `3.13`, and `3.14`.
- A3 requires Nirman-side verification (not solely historical upstream DocuReady CI) across Python 3.11–3.14, reproducible hash-locked dependency installation, package build (`sdist` + `wheel`), isolated out-of-repo wheel execution, full test suite execution, and explicit platform/OS qualification boundaries.

---

## 2. Workflow Changes & Rationale

- **Change (`.github/workflows/tests.yml`):** Added `Deeptiman` to `on.push.branches` (`[ main, Deeptiman, "feat/**", "feature/**", "task/**" ]`) while preserving all existing `pull_request` triggers, the 3.11–3.14 `ubuntu-24.04` matrix, hash-verified lockfile installation, OCR language verification, build, full suite, and isolated wheel checks.
- **Rationale:** `Deeptiman` previously only triggered `Deeptiman Fast Engineering CI` (Windows Server 2022 / Python 3.12), not the full Linux Python 3.11–3.14 matrix.

---

## 3. Lockfile & Dependency Verification

All four versioned lockfiles exist under `requirements/` with SHA-256 hashes:
- `requirements/ci-lock-py3.11.txt` (`1385` `--hash=sha256:` entries)
- `requirements/ci-lock-py3.12.txt` (`1379` `--hash=sha256:` entries)
- `requirements/ci-lock-py3.13.txt` (`1379` `--hash=sha256:` entries)
- `requirements/ci-lock-py3.14.txt` (`1379` `--hash=sha256:` entries)

`tests.yml` selects `requirements/ci-lock-py${{ matrix.python-version }}.txt` with `pip install --require-hashes`, followed by `pip install --no-deps --no-build-isolation -e ".[ui,generator,dev]"`.

---

## 4. Python 3.11–3.14 Matrix Results (Run `46182942788`, `ubuntu-24.04`)

| Job | Runner | Lockfile | Steps 1–12 (Tesseract, Locked Install, Editable Install, Imports/CLI, sdist/wheel Build, OCR Packet 07 & T0.2) | Step 13 (`pytest tests/ -v --tb=short -W "error:::docuready.*"`) | Steps 14–16 (CLI Benchmark/Audit, Packs Lint, Isolated Wheel) | Final Conclusion |
|---|---|---|---|---|---|---|
| `test (3.11)` (`141096395197`) | `ubuntu-24.04` | `ci-lock-py3.11.txt` | **PASS** | **FAIL** | **SKIPPED** | `failure` |
| `test (3.12)` (`141096395271`) | `ubuntu-24.04` | `ci-lock-py3.12.txt` | **PASS** | **FAIL** | **SKIPPED** | `failure` |
| `test (3.13)` (`141096395287`) | `ubuntu-24.04` | `ci-lock-py3.13.txt` | **PASS** | **FAIL** | **SKIPPED** | `failure` |
| `test (3.14)` (`141096394960`) | `ubuntu-24.04` | `ci-lock-py3.14.txt` | **PASS** | **FAIL** | **SKIPPED** | `failure` |

- **Blocker on Step 13 Diagnosis:** Unauthenticated GitHub Actions API `/jobs/{id}/logs` returns `403 Forbidden`, and WSL/Linux is unavailable locally (`WSL exit: 1`). Local Windows execution of `pytest -p no:cacheprovider tests/ -q --tb=short -W "error:::docuready.*"` produced `1012 passed, 14 failed, 22 skipped` (all 14 local failures due to missing `hin.traineddata`/`ori.traineddata` in local Windows Tesseract). Consequently, the exact failing test(s) in Step 13 on `ubuntu-24.04` remain unverified until authenticated CI logs are inspected.

---

## 5. Windows 3.12 Fast CI & Platform Observations

- **Windows Server 2022 / Python 3.12 (`Deeptiman Fast Engineering CI` run [`46182273719`](https://github.com/Smarak-padhi/Nirman_6.0/actions/runs/46182273719)):** **`completed` / `success`** (`3m 02s`), verifying Python Tier 1 regressions (including A1 Loop 03 and A2 Loop 04 memory tests with pinned `eng`/`ori`/`hin` Tesseract), `npm ci`, `npm run lint:types`, and `npm run test:fast`.
- **Platform Differences:** Linux (`ubuntu-24.04`) installs Tesseract via `apt` (`packages.txt`: `tesseract-ocr`, `tesseract-ocr-eng`, `tesseract-ocr-hin`, `tesseract-ocr-ori`, `libtesseract-dev`), whereas Windows uses Chocolatey Tesseract + pinned `tessdata_fast` SHA-256 downloads for `ori`/`hin`. Python `3.11`, `3.13`, and `3.14` are **not** Windows-qualified.

---

## 6. Test-Order & Isolation Analysis

- No `pytest-randomly` or `pytest-order` plugin is installed; adding new test dependencies is out of scope.
- `tests/test_package_contract.py` runs fresh-process subprocess import-order checks (`test_ingest_package_import_is_lazy`, `test_reverse_import_order_extractor_then_normalizer`).
- `tests/test_loop03_skew_recovery.py::test_repeated_deskew_memory_stability` runs inside an isolated `subprocess.run`.

---

## 7. Verified vs. Unverified Combinations & A3 Status

- **Verified on Nirman:**
  - `Windows Server 2022` + `Python 3.12` (Tier 1 Fast Engineering CI run `46182273719` — `success`).
  - `ubuntu-24.04` + `Python 3.11–3.14` lockfile resolution, hash-verified install, editable install, sdist/wheel build, and Packet 07 / T0.2 OCR steps (Steps 1–12 of run `46182942788`).
- **Unverified / Failing on Nirman:**
  - `ubuntu-24.04` + `Python 3.11–3.14` Step 13 (`pytest tests/ -v --tb=short -W "error:::docuready.*"`) failed and Steps 14–16 (isolated wheel, CLI benchmark/audit, `packs lint`) were skipped in run `46182942788`.
  - `Windows` + `Python 3.11 / 3.13 / 3.14` (not tested on Windows).
- **A3 Status:** **`IN PROGRESS`** (upgraded from `OPEN (Nirman)` with Nirman-side matrix enabled, **not `VERIFIED`** because Step 13 failed across all 4 matrix jobs in run `46182942788`).
