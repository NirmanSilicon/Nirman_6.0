# NIRMAN 6.0 — Loop 7 Windows Clean-Machine Report

**Evaluated Commit SHA:** `858a9ab4dc248d4c2dbfca635da929272f161cf2` (`Smarak`)

- **Packaged App & Sidecar (`npm run package` + `PyInstaller`):** **PASS** (verified by `test_loop09_release_integrity.py`, `test_loop10_demo_reliability.py`, and `packaged_sidecar.test.ts` on `858a9ab`).
- **Clean-Machine VM Qualification (`scripts/verify_clean_windows_runtime.ps1`):** **NOT RUN** (no isolated clean Windows VM executed locally; remote GitHub Actions disabled on fork with `HTTP 422`).
- **Upgrade Qualification:** **NOT RUN** (no prior tagged release exists; `git tag -l` empty).
