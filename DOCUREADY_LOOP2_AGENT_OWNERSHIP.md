# DocuReady × NIRMAN 6.0 — Loop 2 Agent Ownership

| Agent / Role | Owned Files | Status |
|---|---|---|
| **Integration Lead (Smarak/Lead)** | `src/docuready/normalize/normalizer.py` (Verhoeff table de-circularization), `src/docuready/ingest/tesseract_discovery.py` & `src/docuready/evidence/calibrator.py` (restored from `14c6d77`), `sidecar/docuready_sidecar.py`, `apps/desktop/src/shared/types.ts`, `apps/desktop/src/main/{sidecar,ipc}.ts`, `apps/desktop/src/preload.ts`, `apps/desktop/src/renderer/{main.tsx,components/ResultsExperience.tsx}`, Loop 2 reports, Git integration & push | `COMPLETED` |
| **Agent 1 (Python Test Recovery)** | `tests/test_tesseract_discovery.py`, `tests/test_eval_harness_v2.py` (root-cause diagnosis of `559ae4a` overwrite) | `COMPLETED` (root causes resolved via Lead restoration from `14c6d77`) |
| **Agent 2 & 9 (Document Quality & Expiry Assistant)** | `src/docuready/evidence/quality_and_expiry.py`, `tests/test_quality_and_expiry.py` | `COMPLETED` (`25 passed`) |
| **Agent 3 & 8 (Evidence Explorer UI)** | `apps/desktop/src/renderer/components/EvidenceExplorerPanel.tsx` | `COMPLETED` (`tsc --noEmit` 0 errors) |
| **Agent 4 (Human OCR Correction)** | `src/docuready/evidence/human_corrections.py`, `tests/test_human_corrections.py` | `COMPLETED` (`5 passed`) |
| **Agent 5 (Smart Intake & ZIP Security)** | `src/docuready/ingest/batch_intake.py`, `tests/test_batch_intake_zip_security.py` | `COMPLETED` (`38 passed`) |
| **Agent 7 (Readiness & Reporting)** | `src/docuready/report/readiness_report.py`, `tests/test_readiness_report.py` | `COMPLETED` (`8 passed`) |
