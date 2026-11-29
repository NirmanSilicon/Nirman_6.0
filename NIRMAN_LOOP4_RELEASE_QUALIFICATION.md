# NIRMAN 6.0 — Loop 4 Release Qualification

**Evaluated Commit SHA:** `7c818f2d6fc99b61b9b5f9a8b712316ea118e91d` (`Smarak`)

| Gate | Status | Evidence |
|---|---|---|
| Consolidation (`Smarak` + `algoryxz` + `feat/susmita-desktop-redesign`) | **PASS** | Clean merge `1305c1e`; `algoryxz` (`abc95e3`) is direct ancestor; `Deeptiman` (`4a19054`, `IN PROGRESS`) excluded |
| Python Full Suite (`python -m pytest -q --tb=short`) | **FAIL** (11/1184) | **1,173 passed, 11 failed, 0 skipped** (`320.19s`); all 11 failures are `test_a4`/`test_a5` default-mode (`pack` vs `legacy`) divergence |
| Desktop Suite & TypeScript (`tsc --noEmit`, `vite build`, `npm test`) | **PASS** | `0` TS errors; Vite build pass; **59 passed, 0 failed, 0 skipped** (`38921.441ms`) |
| Windows Package Build (`PyInstaller` + `npm run package`) | **PASS** | `DocuReady-win32-x64` & `docuready_sidecar.exe` (`packs/` bundled) verified by `test_loop09`/`test_loop10` & `packaged_sidecar.test.ts` |
| Clean-Machine Windows VM Install/Uninstall | **NOT RUN** | `scripts/verify_clean_windows_runtime.ps1` not run on isolated VM (`HTTP 422` on remote CI) |
| Windows Upgrade Qualification | **NOT RUN** | No prior tagged release (`git tag -l` empty) |
| Remote GitHub Actions CI | **BLOCKED** | `gh workflow run` returned `HTTP 422: Actions has been disabled for this repository` |
| Security & Privacy | **PASS** | `0` secrets; PII/path redaction, ZIP traversal, IPC/sandbox boundaries verified |
| PyMuPDF Licensing (`C-LIC-01`) | **BLOCKED** | `pymupdf==2.1` (`Dual Licensed - GNU AFFERO GPL 3.0 or Artifex Commercial License`) pending legal clearance |
| Corpus Provenance | **UNVERIFIED** (partial) | `synthetic_data/`/`eval/`/`evidence/`/`packs/` verified; `DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` (5×) & `screenshots/` (21 PNGs, 0 manifests) **UNVERIFIED** |
| Deeptiman A7 Handoff | **BLOCKED** (`IN PROGRESS`) | `DEEPTIMAN_A7_PHASE3_SESSION_BOUNDARY_REPORT.md` on `4a19054` marks A7 `IN PROGRESS` |

> **Honest Release Status:** Engineering consolidation is complete and core desktop/packaging/golden suites are verified, **not release-ready / not officially approved** due to `C-LIC-01`, the 11 `test_a4`/`test_a5` default-mode failures, `NOT RUN` clean-machine Windows qualification, unverified corpus redistribution assets, and excluded `IN PROGRESS` Deeptiman A7 work.
