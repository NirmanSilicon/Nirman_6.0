# DEEPTIMAN DOCUREADY INTEGRATION ASSESSMENT

**Author:** Antigravity (for Deeptiman — Lane A: Engineering)  
**Target Workspace:** `C:\Users\AYUSH\OneDrive\Desktop\Nirman` (`Smarak-padhi/Nirman_6.0`, branch `Deeptiman`)  
**Date:** 2026-11-28 (IST)

---

## 1. Canonical DocuReady Source Location

- `C:\Users\AYUSH\Downloads\DocuReady-canonical`: **Does not exist.**
- `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`: **Verified existing local checkout** of `https://github.com/Algoryxz/DocuReady.git`. No other DocuReady checkouts were found in `Desktop`, `Downloads`, `Documents`, or `C:\Users\AYUSH`.

---

## 2. Verified Source Repository and SHA

| Attribute | Value |
|---|---|
| **Remote URL (`origin`)** | `https://github.com/Algoryxz/DocuReady.git` |
| **Canonical `origin/main` SHA** | `f85e46a05c3bdb4895773fc82793c82e24cf5908` (Merge PR #101: `feat/t4-2-indic-ocr-evaluation-corpus`) |
| **Local Checkout Branch** | `fix/loop03-memory-test-validity` |
| **Local Checkout HEAD SHA** | `9f57bb877e2fd6f76a16e30ca061fe375721027b` (`test(loop03): enforce fixture, extraction, and deskew-path validity and reconcile 2.0 status`, authored by Deeptiman Parida, 2026-11-28 19:36 IST) |
| **Selected Import SHA** | `9f57bb877e2fd6f76a16e30ca061fe375721027b` (verified Loop 03 test-validity follow-up; strengthens assertions without weakening `< 10.0` MB threshold) |
| **Local Uncommitted / Untracked Files** | `LANE_A_BASELINE_REPORT.md` (evaluated separately as baseline evidence), `INTERFACE_CONTRACTS.md`, `VALIDATION_ENGINE_MIGRATION_DESIGN.md`, `WEEK_1_EXECUTION_REPORT.md`, `memory_profile_loop03.py`, `memory_profile_loop04.py` |
| **Recent Merged PRs on `origin/main`** | PR #94 (`b66b82b`, CI/Windows), PR #95 (`1eca2a5`, Indic dedup), PR #96 (`0e14a6e`, tessdata/provenance), PR #97 (`70b7ea5`, benchmark review), PR #98 (`aa29d07`, cache identity), PR #99 (`9e2b4cf`, 2.0 kickoff baseline), PR #100 (`c3d48ab` / `bf045e2`, CI memory stability), PR #101 (`f85e46a`, T4.2 Indic OCR corpus) |

---

## 3. Existing Project Architecture

DocuReady 2.0 is a multi-layered, offline-first desktop + Python document intelligence system:
1. **Core Python Engine (`src/docuready/`):** `pipeline.py` (`AuditPipeline`), `domain/` (data models/enums), `ingest/` (PyMuPDF + Tesseract OCR, `deskew.py`, `adaptive_ocr.py`, `tesseract_discovery.py`), `normalize/`, `evidence/` (calibration, cross-doc evidence), `rules/` (`PackExecutionEngine`, legacy `DocuReadyValidator`, `slot_classifier.py`, `slot_validator.py`), `outcome/`, `report/` (`redact.py`, `exporter.py`), `interfaces/` (CLI).
2. **Scheme Packs (`packs/`):** Declarative YAML/JSON packs (`generic.demo`, `odisha.subhadra`).
3. **Desktop Frontend (`apps/desktop/`):** Electron + React three-panel Evidence Review Workspace (`src/main/`, `src/renderer/`, `src/shared/`, `tests/`).
4. **Sidecar (`sidecar/`):** `docuready_sidecar.py` and `docuready_sidecar.spec` (PyInstaller).
5. **Evaluation & Test Corpora (`tests/`, `eval/`, `synthetic_data/`):** 1000+ unit/integration/contract/golden tests and T4.2 Indic OCR corpus.
6. **CI/CD & Scripts (`.github/workflows/`, `requirements/`, `scripts/`):** Multi-Python (3.11–3.14) CI (`tests.yml`) and Windows qualification (`windows-release-qualification.yml`).

---

## 4. Existing Implementation Maturity

- **Backend & OCR:** Mature deterministic extraction, deskewing, tessdata discovery, and `PackExecutionEngine` (9 primitives); CI matrix green on PR #100 (`bf045e2`) across Python 3.11–3.14 and Windows qualification.
- **Desktop & Workflow:** Functional 3-panel Evidence Review Workspace and JSON-RPC sidecar, but missing guided slot intake UI, per-slot replacement/re-audit UI, raw-vs-normalized comparison, and session review annotations.
- **Local Test Baseline (per `LANE_A_BASELINE_REPORT.md`):** 943 passed, 34 failed (mostly local `TesseractNotFoundError` because Tesseract is not in Windows `PATH`), 40 skipped.

---

## 5. Lane A (A1–A8) Progress

- **A1 (Loop 03 repeated deskew memory stability; < 10 MB) — `VERIFIED`:** Verified `test_repeated_deskew_memory_stability` across 10 consecutive independent local runs (`0.184–0.320 MB` growth, `< 10.0 MB` preserved), Loop 03 (`6 passed in 18.59s`), extractor/PDF/Tesseract discovery (`29 passed in 3.30s`), and Windows CI run `46181356170` (`success` in `2m 23s` with Tesseract `eng`/`ori`/`hin`).
- **A2 (Loop 04 repeated deskew ingestion memory stability; < 50 MB) — `VERIFIED`:** Verified `test_memory_stability_across_repeated_deskew_ingestion` (`< 50.0 MB` preserved; 10/10 independent pytest runs `3.10–3.34s`, probe `-0.047 MB` growth), full Loop 04 (`7 passed in 8.70s`), A1 intact (`1 passed in 14.55s`), and Windows CI run `46182273719` (`success`). Covers in-memory Pillow/NumPy deskew; full PDF/OCR ingestion memory is covered by A1 (`VERIFIED`).
- **A3 (CI reproducibility & supported Python-version verification) — `IN PROGRESS`:** Enabled `Deeptiman` on `.github/workflows/tests.yml` (`139b09b`, Python 3.11–3.14 `ubuntu-24.04`). Run `46182942788` passed Steps 1–12 (lockfiles/hashes, editable install, sdist/wheel build, Packet 07/T0.2 OCR) on 3.11–3.14, but failed Step 13 (`pytest tests/ -W "error:::docuready.*"`; Steps 14–16 skipped; raw log `403`). Windows 2022 / Python 3.12 Fast CI (`46182273719`) passed. Not `VERIFIED` until all 4 matrix jobs pass.
- **A4 (Production `PackExecutionEngine` integration) — `VERIFIED`:** `AuditPipeline`, CLI (`cli.py`), and `sidecar/docuready_sidecar.py` now default to `PackExecutionEngine` (`packs/generic.demo`) with fail-closed error handling, conflict rejection, and explicit legacy compatibility (`use_legacy_validator=True` / `--legacy-validator`). Verified by `tests/test_a4_pack_default_pipeline.py` (10/10 passed) and preserved legacy compatibility tests.
- **A5 (Document slots, classification, eligibility, and validation) — `IMPLEMENTED — NOT VERIFIED`:** Backend & sidecar (`SlotState`, `SlotStatusSummary`, `PackExecutionEngine`, `AuditPipeline`, `odisha.subhadra` `ration_card` optionality) verified (`154 passed` focused suite) and pure-TS desktop unit tests (`15/15`) passed. Frontend `tsc --noEmit` (`lint:types`), Vite build, and React `DocumentNav` render test remain unverified locally because `apps/desktop/node_modules` is not installed.
- **A6 (Complete applicant workflow) — `IMPLEMENTED — NOT VERIFIED`:** All 6 operations wired end-to-end with secure staging, `SESSION_EXPIRED` handling, lazy `docuready.__init__`, lazy `ingest/__init__`, PyInstaller `packs/` bundling, two-tier CI split (`deeptiman-fast-ci.yml` + `windows-release-qualification.yml`), and `workflow_lifecycle.test.ts` contract alignment (`26/26` non-`node_modules` fast desktop tests passed locally). Pending Fast CI and manual Tier 2 Windows Release Qualification verification.
- **A7 (Replacement, revalidation, re-audit, and reporting consistency) — `IN PROGRESS`:** Backend `replace_document_and_reaudit()` and `redact.py`/`exporter.py` exist; replacement traceability (`replaces`, `SUPERSEDED`), UI/IPC/sidecar replacement flow, `exporter.py:110` `f.remediation` redaction fix, and `AuditResult` / `RedactedAuditResult` DTO alignment remain pending.
- **A8 (Architecture documentation & engineering interface contracts) — `IN PROGRESS`:** 1000+ tests and `docs/07-DOCUREADY-2.0/` exist; formal interface contracts for Akriti & Smarak and E2E workflow/replacement tests remain pending.
- **Intelligence Expansion Track (`DOCUREADY_INTELLIGENCE_EXPANSION_ROADMAP.md`):** Establishes `DI-01`–`DI-11` as a post-foundation roadmap layered on A4–A8 (P0: `DI-01`/`DI-02`/`DI-06`; P1: `DI-03`–`DI-05`; P2: `DI-07`/`DI-08`; P3: `DI-09`/`DI-10`; Research/Gated: `DI-11`), preserving A1–A8 statuses, Smarak's proposed security/integration governance (`PROPOSED — AWAITING AGREEMENT`), and Akriti's independent evaluation authority.

---

## 6. Integration Strategy (DocuReady → Nirman 6.0)

1. **Direct Source Integration on `Deeptiman`:** Incorporate the clean `git archive` snapshot of `9f57bb877e2fd6f76a16e30ca061fe375721027b` into `Smarak-padhi/Nirman_6.0` root on branch `Deeptiman`, preserving `DEEPTIMAN_REPOSITORY_BASELINE.md`, `DEEPTIMAN_PROJECT_SCOPE.md`, `DEEPTIMAN_DOCUREADY_INTEGRATION_ASSESSMENT.md`, and Nirman's `algoryxz.txt`.
2. **Provenance Preservation:** Record the exact source repository URL (`https://github.com/Algoryxz/DocuReady.git`) and commit SHA (`9f57bb877e2fd6f76a16e30ca061fe375721027b`) in `DOCUREADY_INTEGRATION_PROVENANCE.md` and the commit message.
3. **Reproducibility:** Carry `pyproject.toml`, `requirements.txt`, `requirements/ci-lock-py*.txt`, `packages.txt`, `apps/desktop/package.json` + lockfile, and `.github/workflows/`.
4. **Team Integration:** Keep all Lane A work on `Deeptiman`; Smarak integrates `Deeptiman` into `algoryxz` for Nirman 6.0 milestones.

---

## 7. Required Source Files and Exclusions

### Required Source & Config
- `src/`, `apps/desktop/` (source, configs, tests), `sidecar/`, `packs/`, `tests/`, `eval/`, `synthetic_data/`, `scripts/`, `docs/`, `assets/`, `site/`, `presentation/`, `screenshots/`
- Root manifests & governance: `pyproject.toml`, `requirements.txt`, `requirements/`, `packages.txt`, `LICENSE`, `NOTICE`, `THIRD_PARTY_LICENSES.md`, `LICENSING_DECISION.md`, `DEPENDENCY_INVENTORY.md`, `PRIVACY_NETWORK_AUDIT.md`, `SECURITY.md`, `README.md`, `CONTRIBUTING.md`, `.github/workflows/`
- Merged `.gitignore` combining Nirman's (`branchcreation.sh`, `.env`) and DocuReady's exclusions.

### Mandatory Exclusions (Must NOT Be Copied)
- `.git/` (DocuReady's internal git dir — never overwrite Nirman's `.git/`)
- `.venv/`, `env/`, `venv/`, `apps/desktop/node_modules/`
- `__pycache__/`, `*.pyc`, `.pytest_cache/`, `.hypothesis/`, `.coverage`, `htmlcov/`
- Build/release outputs: `build/`, `dist/`, `out/`, `release/`, `.vite/`, `*.egg-info/`
- Secrets & local scratch: `.env`, `.streamlit/secrets.toml`, `*.log`, `memory_profile_loop03.py`, `memory_profile_loop04.py`, `.planning/`, `scratch/`

---

## 8. Team Ownership Boundaries

- **Deeptiman (Lane A):** Engineering (`src/docuready/**`, `sidecar/**`, `packs/**`, `apps/desktop/**`, engineering tests in `tests/`, and architecture docs) on branch `Deeptiman`.
- **Akriti (Evaluation):** `eval/**`, `synthetic_data/**`, and independent scoring/benchmark decisions (`eval/t4_2_indic_ocr/` 24-doc benchmark).
- **Smarak (Security & Integration):** Security/licensing acceptance (`LICENSING_DECISION.md`, `PRIVACY_NETWORK_AUDIT.md`), merging `Deeptiman` into `algoryxz`, and Nirman upstream submission.

---

## 9. Risks and Unresolved Decisions

1. **Local Windows Tesseract:** Not installed in `PATH` on this machine; causes local OCR test failures (`TesseractNotFoundError`) while CI passes.
2. **AGPLv3 / PyMuPDF Licensing Gate:** Remains `OPEN` for Smarak's review before public distribution.
3. **Milestone Pressure:** Nirman First Progress Submission is 28 Nov 2026 at 9:00 PM IST.

---

## 10. Recommended First Implementation Task

1. Import the clean `9f57bb8` snapshot into Nirman `Deeptiman` with a merged `.gitignore` and `DOCUREADY_INTEGRATION_PROVENANCE.md`, verify SHA-256 hashes and local smoke/pytest status, and commit + push `Deeptiman`.
2. Proceed with A4 (`PackExecutionEngine` default in `AuditPipeline`), A5 (slot unification), and A6/A7 (applicant workflow, replacement & re-audit, reporting) per the Lane A charter.
