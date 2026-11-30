# NIRMAN 6.0 — Loop 2 Artifact Inventory

**Working Branch:** `Smarak`  

## Golden & Protected Baselines
- `tests/golden/legacy_v0/GOLDEN_BASELINE.json`: `467,343` bytes, SHA-256 `e8fb1a6b842a47089937777133de79e1e7f704bee591d5b4471a1a90bc8c5fa9`
- `tests/golden/legacy_v0/GOLDEN_BASELINE_HASHES.txt`: `6,610` bytes, SHA-256 `de8198e89c27cfaab85f3d622735d7c89721ea0f6544e659e379b6755ef8ac86`

## Ignored Generated Build Artifacts (Not Committed)
- `sidecar/dist/docuready_sidecar/` (PyInstaller bundle with `tesseract/` and `packs/`)
- `sidecar/build/` (PyInstaller intermediate build cache)
- `apps/desktop/out/DocuReady-win32-x64/` (Electron Forge packaged app)
- `apps/desktop/out/make/` (`DocuReady-0.1.0-Setup.exe`, `DocuReady-win32-x64-0.1.0.zip`, `DocuReady-0.1.0-full.nupkg`, `RELEASES`)
- `apps/desktop/.vite/` (Vite build output)
- `apps/desktop/node_modules/` (local junction)
