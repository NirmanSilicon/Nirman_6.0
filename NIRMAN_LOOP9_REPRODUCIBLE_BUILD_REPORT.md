# NIRMAN 6.0 — Loop 9 Reproducible Build Report

**Verified Commit SHA:** `256b27ee87938e8aab88e0e2feaee4cf86de5b31` (`Smarak`)  
**Environment:** Node `v24.13.0`, npm `11.6.2`, Windows 11 x64  

## Fresh Dependency Installation & Build
- Removed the previous `apps/desktop/node_modules` directory junction and ran `npm ci` from `apps/desktop/package-lock.json`:
  - **Result:** `PASS` — `added 241 packages, and audited 242 packages in 25s`, `0 vulnerabilities`.
- `npx tsc --noEmit`: **PASS** (`0` errors).
- `npx vite build --config vite.renderer.config.ts`: **PASS**.
- `npm test`: **PASS** — **59 passed, 0 failed, 0 skipped** (`23739.6796ms`).
- `npm run package`: **PASS** (`DocuReady-win32-x64` built with `docuready_sidecar.exe`, `packs/`, and `tesseract/` included from PyInstaller build at `858a9ab`).
