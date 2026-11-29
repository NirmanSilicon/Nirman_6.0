# NIRMAN 6.0 — Final Test & Build Report

**Verified Commit SHA:** `7c818f2d6fc99b61b9b5f9a8b712316ea118e91d` (`Smarak`)

## 1. Python Full Suite (`python -m pytest -q --tb=short`)
- **Result:** **1,173 passed, 11 failed, 0 skipped**, 3 warnings in `320.19s` (`0:05:20`).
- **Failures (11):** `tests/test_a4_pack_default_pipeline.py` (6) and `tests/test_a5_document_slots.py` (5) — all due to default-mode divergence (`AuditPipeline()` defaults to `legacy` in `Smarak` to preserve 48+ golden/Loop 06–10/desktop parity tests, whereas A4/A5 expect `pack`).
- **Passing Coverage:** Golden baselines, B1–B7, Subhadra, A6 workflow, Indic eval, Batch Workspace, Scheme Governance, Readiness Reporting, ZIP/IPC security, `test_loop09_release_integrity.py`, and `test_loop10_demo_reliability.py`.

## 2. Desktop & Packaging (`apps/desktop`)
- `npx tsc --noEmit`: **PASS** (`0` errors).
- `npx vite build --config vite.renderer.config.ts`: **PASS**.
- `npm test`: **PASS** — **59 passed, 0 failed, 0 skipped** (`38921.441ms`).
- `npm run package` (at `e56a1bf`) & PyInstaller sidecar (`packs/` bundled): **PASS**.

## 3. Clean-Machine Windows Qualification
- **Clean-VM Install/Uninstall (`scripts/verify_clean_windows_runtime.ps1`):** **NOT RUN**.
- **Upgrade Qualification:** **NOT RUN** (no prior tagged release).
