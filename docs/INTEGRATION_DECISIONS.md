# Four-Way Integration & Redesign Decisions

**Target:** `Smarak-padhi/Nirman_6.0:algoryxz` -> `NirmanSilicon/Nirman_6.0:algoryxz` (PR #23)  
**Governance Status:** S1.0 remains **Submitted — Awaiting Review**. Phase 3 baseline is **NOT approved**.

---

## 1. Contributor Integration Summary

| Contributor | Source / PR | Integration Outcome | Notes |
|---|---|---|---|
| **Akriti** | PR #2 (`akriti`) | **Integrated** | Lane B reports, Tesseract 5.5.5 evidence, and 8 published review handoffs (`docs/validation/lane-b/review-handoff/01..08`). |
| **Susmita** | PR #3 (`Susmita`), PR #1 (`feat/susmita-site-redesign`), PR #6 (`feat/susmita-desktop-redesign`) | **PR #3 & PR #1 Integrated; PR #6 Deferred for Adaptation** | S1.0 domain/UX specs and public website (`site/`) integrated cleanly. PR #6 (`feat/susmita-desktop-redesign`) is reviewed separately below. |
| **Deeptiman** | PR #4 (`Deeptiman`) | **Integrated** | DocuReady 2.0 baseline, A1–A6 engineering, `PackExecutionEngine`, slot/workflow UI, and `.github/workflows/` CI. |
| **Smarak** | PR #5 (`integration/algoryxz-docs-20261129`) + Backend B1–B3, B6 | **Integrated** | Docs reconciliation (`README.md`, `INTEGRATION_PLAN.md`, `PROJECT_STATUS.md`), Indic name normalization (B1), Indic applicant-name extraction (B2), PyInstaller Tesseract bundling (B3), `.gitattributes` binary rules (B6), and CI `algoryxz` triggers. |

---

## 2. Independent Review: Desktop Redesign (PR #6) vs Website Redesign (PR #1)

### A. Website Redesign (PR #1 — `feat/susmita-site-redesign`)
- **Compatibility:** Touches `site/` only (`site/index.html`, `site/src/main.js`, `site/package.json`, `site/vite.config.js`, `site/vercel.json`). Zero overlap with `apps/desktop/` or `src/`.
- **Decision:** **Adopted directly.** Informational showcase does not process applicant documents and aligns with the product boundary.

### B. Desktop Redesign (PR #6 — `feat/susmita-desktop-redesign`)
- **Compatibility:** Branched from `7ceba7e` (prior to Deeptiman's A5/A6 commits `8937c4b`, `6d6ccf3`, `af06cc1`, `375cbd7`). Merging PR #6 directly would overwrite the A5/A6 applicant workflow integration and break `apps/desktop/tests/workflow_lifecycle.test.ts` and `document_nav.test.ts`.
- **Decision:** **Deferred for targeted adaptation.** Preserve Deeptiman's verified A5/A6 `apps/desktop/src/renderer/` implementation for this release candidate; adopt visual polish tokens from PR #6 in a follow-up PR without regressing A5/A6 workflow contracts.

---

## 3. Backend Workstreams & Pending Owner Decisions

- **B1 (Indic-script name normalization):** Integrated (`src/docuready/normalize/normalizer.py`, `tests/test_normalizer.py`). Preserves Devanagari/Odia scripts, virama, and nukta; routes cross-script transliterations to `REVIEW`.
- **B2 (Applicant-name extraction):** Integrated (`src/docuready/ingest/extractor.py`, `tests/test_indic_applicant_extraction.py`). Supports `APPLICANT:` plus Hindi and Odia labels.
- **B3 (Tesseract packaging):** Integrated (`sidecar/docuready_sidecar.spec`, `sidecar/tessdata_extra/`).
- **B4 (Aadhaar watermark filtering):** **NOT implemented** — blocked pending security/privacy owner review of false-rejection and tampering-masking risks.
- **B5 (Cross-document intelligence):** Audited; S1.0 schema and contracts remain frozen.
- **B6 (Golden-file byte integrity):** Preserved Deeptiman's 4 `eol=crlf` golden rules in `.gitattributes` and added binary rules for PDF/PNG/traineddata.
- **B7 (Dependencies & licensing):** `pymupdf==2.1` (`AGPLv3`) distribution clearance remains **OPEN**.
