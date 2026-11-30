# NIRMAN 6.0 — Release Readiness Report

**Candidate Branch:** `Smarak-padhi/Nirman_6.0:Smarak` (verified at `7c818f2d6fc99b61b9b5f9a8b712316ea118e91d`)  
**Target Shared Branch:** `Smarak-padhi/Nirman_6.0:algoryxz`

| Release Gate | Status | Evidence | Remaining Action |
|---|---|---|---|
| Four-contributor consolidation | **PASS** | `Smarak` (`7c818f2`) includes `algoryxz` (`abc95e3`) + `feat/susmita-desktop-redesign` (`eeb57d9`); `Deeptiman` (`4a19054`, `IN PROGRESS`) excluded | Integrate Deeptiman A7 after completion signal |
| Python full suite | **FAIL** (11/1184) | `1,173 passed, 11 failed, 0 skipped` (`320.19s`) on `7c818f2` | Resolve A4/A5 default-mode (`pack` vs `legacy`) contract decision |
| Desktop full suite | **PASS** | `59 passed, 0 failed, 0 skipped` on `7c818f2` | None |
| TypeScript & production build | **PASS** | `tsc --noEmit` `0` errors; Vite build pass; `npm run package` pass | None |
| Remote GitHub Actions CI | **BLOCKED** | `HTTP 422: Actions has been disabled for this repository` | Enable Actions or run on upstream CI |
| Clean-machine Windows VM | **NOT RUN** | `scripts/verify_clean_windows_runtime.ps1` not run on isolated VM | Run on clean Windows VM |
| Windows upgrade | **NOT RUN** | No prior tagged release (`git tag -l` empty) | Establish baseline release tag first |
| Security & privacy | **PASS** | `0` secrets; PII/path redaction, ZIP/IPC/workspace isolation verified | None |
| PyMuPDF licensing (`C-LIC-01`) | **BLOCKED** | `pymupdf==2.1` (`AGPLv3` / Artifex Commercial License) | Legal clearance or backend replacement |
| Corpus provenance | **UNVERIFIED** (partial) | `DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` (5×) & `screenshots/` (21 PNGs, 0 manifests) unverified | Document/verify redistribution rights |

**Honest Release Status:** Consolidation complete and Draft PR ready; **NOT release-ready / NOT officially approved** while `C-LIC-01`, 11 `test_a4`/`test_a5` failures, clean-VM Windows qualification, corpus redistribution, and Deeptiman A7 remain open.
