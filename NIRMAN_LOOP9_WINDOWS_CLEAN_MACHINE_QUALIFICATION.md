# NIRMAN 6.0 — Loop 9 Windows Clean-Machine Qualification

**Candidate SHA:** `256b27ee87938e8aab88e0e2feaee4cf86de5b31` (`Smarak`)

- **Clean-Machine Install / Runtime / Uninstall (`scripts/verify_clean_windows_runtime.ps1`):** **NOT RUN** (no isolated clean Windows 10/11 x64 VM available locally; remote GitHub Actions disabled on fork with `HTTP 422`).
- **Upgrade Qualification:** **NOT APPLICABLE** for first-release qualification (no prior tagged release exists; `git tag -l` is empty).
- **Required Environment to Close:** An isolated clean Windows 10/11 x64 VM executing `scripts/verify_clean_windows_runtime.ps1` against `DocuReady-0.1.0-Setup.exe` and `DocuReady-win32-x64-0.1.0.zip`.
