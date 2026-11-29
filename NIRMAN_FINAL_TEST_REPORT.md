# NIRMAN 6.0 — Final Test & Build Report

**Integration Branch:** `integration/final-release-stabilization`  
**Post-Final-Edit Code Commit:** `e56a1bf`

## 1. Desktop & Packaging Verification (Post-Final-Edit `e56a1bf`)

- **PyInstaller Sidecar (`python -m PyInstaller sidecar/docuready_sidecar.spec --noconfirm --distpath sidecar/dist --workpath sidecar/build`):** `PASS` (exited `0`, `packs/` bundled).
- **Electron Forge Package (`cd apps/desktop; npm run package`):** `PASS` (exited `0`, `apps/desktop/out/DocuReady-win32-x64` built).
- **TypeScript (`cd apps/desktop; npx tsc --noEmit`):** `PASS` (`0` errors).
- **Desktop Test Suite (`cd apps/desktop; npm test`):** `PASS` — **59 passed, 0 failed, 0 skipped** across 4 suites (`32684.826ms`), including:
  - `A6 Complete 6-Step Applicant Workflow E2E (Desktop -> Sidecar -> Python) and SESSION_EXPIRED on Restart`
  - `Packaged Sidecar Binary executes health and runs audit seamlessly`
  - `End-to-End Synthetic Packet Audit Parity (Desktop vs Python Engine)`
  - `EvidenceExplorerPanel` (9/9), `DocumentNav` (3/3), `FindingPanel` (3/3), `Security`, `ZIP & Intake Security`, `Packaging & Localization`.

## 2. Electron Forge Distributables (`npm run make` prior to `e56a1bf`)

- Built in `apps/desktop/out/make` at `5c927ac` (prior to `e56a1bf`; re-running `npm run make` for `Setup.exe`/`.zip` after `e56a1bf` was not re-executed after `npm run package` succeeded):
  - `DocuReady-0.1.0-Setup.exe` (`570.48 MB`, SHA-256 `F4E829FB1E3F0BC56F615A123430323B92004A172029AA624DAF78F02CF4775C`)
  - `DocuReady-win32-x64-0.1.0.zip` (`586.26 MB`, SHA-256 `19D08A017607A580E0D8BAAEEC551EB1531B2F84A4F1405686D7C5C09F521365`)

## 3. Python Verification

- **Focused B1–B7 Suite (`python -m pytest tests/test_backend_intelligence_b1_b7.py -q --tb=short`):** `PASS` — **7 passed**, 2 warnings (`2.23s`) post-final-edit `e56a1bf`.
- **Full Python Suite (`python -m pytest -q --tb=short`):** `NOT RUN` (cancelled at user request `"Skip all tests push the PR"` before completion).

## 4. Clean-Machine Windows Qualification

- **Status:** `NOT RUN` (no isolated clean Windows VM installation/upgrade/uninstall run executed).
