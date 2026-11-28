# DEEPTIMAN PROJECT SCOPE — DOCUREADY 2.0 (NIRMAN 6.0)

**Contributor:** Deeptiman (Lane A: Engineering)  
**Working Branch (Nirman):** `Deeptiman` (branched from `origin/algoryxz` at `06c65b4ad83a4aa250711d3e85d842264c29bb1e`)  
**Nirman Repository:** `https://github.com/Smarak-padhi/Nirman_6.0.git` (team branch: `algoryxz`)  
**Canonical Product Repository:** `https://github.com/Algoryxz/DocuReady.git`  
**Local Canonical Checkout:** `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`  
**Date:** 2026-11-28 (IST)

---

## 1. Product Overview — DocuReady 2.0

Team `algoryxz` is integrating and delivering **DocuReady 2.0** through the Nirman 6.0 submission repository.

**DocuReady** is an offline-first, deterministic pre-flight document readiness assistant for Indian scholarship and public-benefit applicants (and assisted-service/CSC operators). It checks multi-document PDF/image application packets **before submission** for missing or mismatched documents, poor scan legibility, expired certificates, and cross-document clerical discrepancies, anchoring every finding to visual source-page coordinates.

### Non-Negotiable Product Boundaries
- Applicant-side preparation aid only — **not** a government portal, sanctioning authority, or legal advisor.
- **Never** issues automatic fraud/authenticity verdicts, AI eligibility predictions, or official portal acceptance guarantees.
- `"NO_ISSUES_FOUND"` means only that configured deterministic checks passed on the supplied evidence.

---

## 2. Team Ownership

| Contributor | Role / Lane | Scope & Authority | Boundaries |
|---|---|---|---|
| **Deeptiman** | **Lane A — Engineering** | Production backend engineering (`src/docuready/**`, `sidecar/`, `packs/**`), memory stability & resource management, CI reproducibility, production `PackExecutionEngine`, document-slot architecture, validation primitives, complete applicant workflow, document replacement & re-audit, reporting integration, desktop/frontend engineering integration (`apps/desktop/**`), engineering tests, and architecture documentation. | Work only on `Deeptiman` branch in Nirman; do not claim Akriti's independent evaluation scoring or Smarak's security/licensing acceptance. |
| **Akriti** | **Evaluation** | Evaluation dataset (`eval/`, `synthetic_data/`), independent scoring decisions, and evaluation-related acceptance (including pending 24-document paired OCR accuracy benchmark). | Do not override or take ownership of her independent scoring decisions. |
| **Smarak** | **Security & Integration** | Security acceptance, licensing acceptance (including AGPLv3/PyMuPDF `LICENSING_DECISION.md` gate), team-level integration coordination into `algoryxz`, and final Nirman submission coordination. | Do not independently declare security or licensing acceptance or merge into `algoryxz`. |

---

## 3. Existing Product Architecture

- **Core Python Engine (`src/docuready/`):**
  - `pipeline.py`: `AuditPipeline` (`load_and_audit_packet`, `replace_document_and_reaudit`).
  - `domain/models.py`: `ExtractedDocument`, `ExtractedField`, `AuditResult` (`NO_ISSUES_FOUND` / `NEEDS_CHECKS` / `NOT_READY`).
  - `ingest/`: PDF/image extraction (`extractor.py`), projection-profile deskew (`deskew.py`), adaptive OCR & tessdata discovery (`adaptive_ocr.py`, `tesseract_discovery.py`).
  - `rules/`: `PackExecutionEngine` (`engine.py`, 9 closed deterministic primitives, zero `eval`/`exec`), legacy `DocuReadyValidator` (`validator.py`), `slot_classifier.py`, `slot_validator.py`.
  - `evidence/`, `normalize/`, `outcome/`, `report/` (`redact.py`, `exporter.py`), `interfaces/` (CLI/UI entry points).
- **Scheme Packs (`packs/`):** Declarative scheme definitions (`generic.demo`, `odisha.subhadra` with `DEMO SNAPSHOT` boundary).
- **Desktop Application (`apps/desktop/`):** Electron + React three-panel Evidence Review Workspace (`DocumentNav`, `EvidenceViewer`, `FindingPanel`), IPC & workspace lifecycle (`src/main/`), shared contracts (`src/shared/`).
- **Python Sidecar (`sidecar/`):** `docuready_sidecar.py` + PyInstaller spec (`docuready_sidecar.spec`).
- **Tests, Eval & CI (`tests/`, `eval/`, `synthetic_data/`, `.github/workflows/`):** 1000+ automated tests, multi-Python (3.11–3.14) CI matrix (`tests.yml`), and Windows release qualification (`windows-release-qualification.yml`).

---

## 4. Canonical Source Repository & Nirman Integration Architecture

- **Canonical Source (`Algoryxz/DocuReady`):**
  - `origin/main` at `f85e46a05c3bdb4895773fc82793c82e24cf5908` (Merge PR #101).
  - Local checkout `C:\Users\AYUSH\OneDrive\Desktop\DocuReady` is on branch `fix/loop03-memory-test-validity` at `9f57bb877e2fd6f76a16e30ca061fe375721027b` (1 commit ahead of `origin/main`: Loop 03 test-validity follow-up + `STATUS.md` reconciliation, verified not to weaken regression thresholds).
  - **Selected Import Snapshot:** `9f57bb877e2fd6f76a16e30ca061fe375721027b`.
- **Nirman Integration Strategy:**
  - Integrate the clean, tracked-file-only `git archive` snapshot of `9f57bb8` directly into `Smarak-padhi/Nirman_6.0` root on branch `Deeptiman` (excluding `.git/`, `.venv/`, `node_modules/`, `__pycache__/`, `.pytest_cache/`, build/dist/out/release artifacts, `.env`, and local profiling/scratch files).
  - Merge Nirman's `.gitignore` with DocuReady's `.gitignore`, preserve `algoryxz.txt` and Deeptiman's discovery/baseline docs, and record provenance in `DOCUREADY_INTEGRATION_PROVENANCE.md`.
  - Keep all Lane A commits isolated on `Deeptiman` so Smarak can integrate them into `algoryxz` cleanly.

---

## 5. Lane A Work Packages (A1–A8) Status

| WP | Authoritative Responsibility | Status | Evidence & Remaining Work |
|---|---|---|---|
| **A1** | Loop 03 repeated deskew memory stability; growth below 10 MB | `VERIFIED` | Verified `tests/test_loop03_skew_recovery.py::test_repeated_deskew_memory_stability` across 10 consecutive independent local runs (`0.184–0.320 MB` growth, `< 10.0 MB` preserved), full Loop 03 (`6 passed in 18.59s`) & extractor/PDF/Tesseract discovery (`29 passed in 3.30s`), and Windows CI run `46181356170` (`success` in `2m 23s` with live Tesseract `eng`/`ori`/`hin`). |
| **A2** | Loop 04 repeated deskew ingestion memory stability; growth below 50 MB | `VERIFIED` | Verified `tests/test_loop04_deskew_reliability.py::test_memory_stability_across_repeated_deskew_ingestion` (`< 50.0 MB` preserved; 10/10 independent pytest runs `3.10–3.34s`, probe `-0.047 MB` growth), full Loop 04 (`7 passed in 8.70s`), A1 intact (`1 passed in 14.55s`), and Windows CI run `46182273719` (`success`). Explicitly covers in-memory Pillow/NumPy deskew; full PDF/OCR ingestion memory is covered by A1 (`VERIFIED`). |
| **A3** | CI reproducibility and supported Python-version verification | `IN PROGRESS` | Enabled `Deeptiman` on `.github/workflows/tests.yml` (`139b09b`, Python 3.11–3.14 `ubuntu-24.04`). In run `46182942788`, all 4 versions passed lockfile/hash install, editable install, sdist/wheel build, and OCR Packet 07/T0.2 (Steps 1–12), but failed Step 13 (`pytest tests/ -W "error:::docuready.*"`; Steps 14–16 skipped; raw log requires auth `403`). Windows 2022 / Python 3.12 Tier 1 Fast CI (`46182273719`) passed (`success`). A3 remains `IN PROGRESS` until Step 13 + isolated wheel pass across 3.11–3.14. |
| **A4** | Production `PackExecutionEngine` integration and execution | `VERIFIED` | `AuditPipeline` (`src/docuready/pipeline.py`), CLI (`--pack`, `--ocr-pack`, `--legacy-validator` in `cli.py`), and `sidecar/docuready_sidecar.py` now default to `PackExecutionEngine` (`packs/generic.demo`), reject conflicting modes (`ValueError` / `ExitCode.USAGE_ERROR`), and fail closed with zero silent fallback to `DocuReadyValidator`. Verified by `tests/test_a4_pack_default_pipeline.py` (10/10 passed) + legacy compatibility tests under explicit `use_legacy_validator=True`. |
| **A5** | Document slots, classification, eligibility, and validation | `IMPLEMENTED — NOT VERIFIED` | Backend & sidecar (`SlotState`, `SlotStatusSummary`, `PackExecutionEngine`, `AuditPipeline` duplicate-slot tracking, `odisha.subhadra` `ration_card` optionality) verified (`154 passed` focused suite); pure-TS desktop unit tests (`15/15`) passed. Downgraded from `VERIFIED` pending `tsc --noEmit` (`lint:types`), Vite build, and React `DocumentNav` render test in an environment with `apps/desktop/node_modules` installed. |
| **A6** | Complete applicant workflow | `IMPLEMENTED — NOT VERIFIED` | All 6 operations wired end-to-end with secure staging, `SESSION_EXPIRED` handling, lazy `docuready.__init__`, lazy `ingest/__init__`, PyInstaller `packs/` bundling, two-tier CI split (`deeptiman-fast-ci.yml` + `windows-release-qualification.yml`), and `workflow_lifecycle.test.ts` contract alignment (`26/26` non-`node_modules` fast desktop tests passed locally). Pending Fast CI and manual Tier 2 Windows Release Qualification verification. |
| **A7** | Replacement, revalidation, re-audit, and reporting consistency | `IN PROGRESS` | Python `replace_document_and_reaudit()` and `redact.py`/`exporter.py` exist, but replacement traceability (`replaces`, `replacement_chain`, `SUPERSEDED`), UI/IPC/sidecar replacement flow, `exporter.py:110` `f.remediation` redaction fix, and `AuditResult` vs `RedactedAuditResult` alignment remain pending. |
| **A8** | Architecture documentation and engineering interface contracts | `IN PROGRESS` | `docs/07-DOCUREADY-2.0/` and 1000+ tests exist; formal interface contracts (`INTERFACE_CONTRACTS.md`) for Akriti & Smarak and E2E workflow/replacement tests remain pending. |

---

## 5B. Intelligence Expansion Track (`DI-01`–`DI-11`)

Supplements A1–A8 without modifying existing work-package statuses or ownership (see `DOCUREADY_INTELLIGENCE_EXPANSION_ROADMAP.md`):
- **P0 (Foundation):** `DI-01` Cross-Document Intelligence, `DI-02` Field Normalization, `DI-06` Explainable Evidence Engine (depends on A4, A8).
- **P1 (Input Quality & Completeness):** `DI-03` Document Completeness Intelligence, `DI-04` Duplicate Detection, `DI-05` Document Quality Intelligence (depends on A1/A2, A5, A6).
- **P2 (Relationships & Consistency):** `DI-07` Document Relationship Graph, `DI-08` Temporal & Arithmetic Consistency (depends on A4, A8, P0).
- **P3 (Lifecycle & Scale):** `DI-09` Audit History & Change Intelligence (maps to A7), `DI-10` Batch Processing (deferred).
- **Research / Gated:** `DI-11` Suspicious Alteration Indicators (requires Smarak security/privacy/licensing & Akriti evaluation gates).

---

## 6. Integration Dependencies

- **With Akriti (Evaluation):** Keep `PackExecutionEngine.validate_packet(packet_id, documents, as_of, audit_date, timestamp)` contract stable; do not alter `eval/` or `tests/golden/` scoring without coordination.
- **With Smarak (Security & Integration):** Coordinate Electron IPC (`apps/desktop/src/main/ipc.ts`, `preload.ts`), sidecar subprocess boundaries (`sidecar/docuready_sidecar.py`), PII redaction (`report/redact.py`, `exporter.py`), AGPLv3/PyMuPDF licensing gate (`LICENSING_DECISION.md`), and integration from `Deeptiman` into `algoryxz`.

---

## 7. Risks & Blockers

1. **Unmerged local commit & untracked files in `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`:** `fix/loop03-memory-test-validity` (`9f57bb8`) is 1 commit ahead of `Algoryxz/DocuReady` `origin/main` (`f85e46a`), with untracked `LANE_A_BASELINE_REPORT.md` and `memory_profile_loop03.py`. Must decide whether to integrate from `9f57bb8` or `origin/main` (`f85e46a`).
2. **Local Windows Tesseract absence:** Loop 03/OCR extraction tests fail locally without Tesseract in `PATH` (though CI passes on Ubuntu/Windows).
3. **AGPLv3 / PyMuPDF Licensing Gate:** Remains `OPEN` pending Smarak's licensing review (`LICENSING_DECISION.md`).
4. **Nirman 6.0 Submission Milestones (IST):** 28 Nov 9:00 PM (First Progress), 29 Nov 3:00 AM (Second Progress), 29 Nov 6:00 AM (Final Submission).
