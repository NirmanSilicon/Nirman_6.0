# NIRMAN 6.0 — Loop 4 Windows Qualification Report

**Integration Branch:** `integration/final-release-stabilization` (`23172c156e940c30e332a360c731242edc7e2df6`, code at `e56a1bf`)

## 1. Packaging & Harness Inspection

- **Qualification Script:** `scripts/verify_clean_windows_runtime.ps1` (verified as the exact script invoked by `.github/workflows/windows-release-qualification.yml`).
- **Bundled Sidecar & Packs:** `sidecar/docuready_sidecar.spec` bundles `tesseract/` and `packs/` into `sidecar/dist/docuready_sidecar` (`PyInstaller` exited `0` at `e56a1bf`).
- **Packaged App (`npm run package` at `e56a1bf`):** `PASS` — `apps/desktop/out/DocuReady-win32-x64` built, and `npm test` (`59/59`) verified packaged sidecar health, audit parity, and A6 E2E.
- **Distributables (`npm run make` at `5c927ac`, prior to `e56a1bf`):**
  - `DocuReady-0.1.0-Setup.exe` (`570.48 MB`, SHA-256 `F4E829FB1E3F0BC56F615A123430323B92004A172029AA624DAF78F02CF4775C`)
  - `DocuReady-win32-x64-0.1.0.zip` (`586.26 MB`, SHA-256 `19D08A017607A580E0D8BAAEEC551EB1531B2F84A4F1405686D7C5C09F521365`)

## 2. Clean-Machine & Upgrade Qualification

- **Clean-Machine Install / Uninstall (`verify_clean_windows_runtime.ps1`):** **NOT RUN** (remote GitHub Actions disabled with `HTTP 422`; no isolated clean Windows VM used locally).
- **Upgrade Qualification:** **NOT RUN** (no previous tagged release installer exists; `git tag -l` is empty).

## 3. Clean-Machine Execution Command (For Disposable Windows VM)

```powershell
cd apps\desktop; npm run make; cd ..\..
powershell -ExecutionPolicy Bypass -File scripts\verify_clean_windows_runtime.ps1
```
