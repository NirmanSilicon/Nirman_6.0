# NIRMAN 6.0 — Loop 9 Final Release Gate Matrix

**Candidate Branch:** `Smarak` (`256b27ee87938e8aab88e0e2feaee4cf86de5b31`, identical application-code tree to `858a9ab`)

| Gate | Status | Evidence |
|---|---|---|
| Python regression (`1,182` tests) | **PASS** | Reused from `858a9ab`: `1,182 passed, 0 failed, 0 skipped` (`254.11s`) |
| Desktop tests | **PASS** | Executed after clean `npm ci`: `59 passed, 0 failed, 0 skipped` (`23.74s`) |
| TypeScript | **PASS** | `npx tsc --noEmit` after clean `npm ci`: `0` errors |
| Vite build | **PASS** | `npx vite build --config vite.renderer.config.ts`: PASS |
| Dependency installation (`npm ci`) | **PASS** | `added 241 packages, 0 vulnerabilities in 25s` |
| Electron packaging | **PASS** | `npm run package` exited `0` (`DocuReady-win32-x64`) |
| PyInstaller | **PASS** | Reused from `858a9ab`: `docuready_sidecar.exe` with `packs/` & `tesseract/` |
| Windows installation | **NOT RUN** | No isolated clean Windows VM executed (`HTTP 422` on remote CI) |
| Windows runtime (clean VM) | **NOT RUN** | Same as above |
| Windows uninstallation | **NOT RUN** | Same as above |
| Upgrade qualification | **NOT APPLICABLE** | First-release qualification (no prior tagged release) |
| Security / privacy | **PASS** | `0` secrets; PII/path redaction, ZIP/IPC/sandbox/isolation verified |
| PyMuPDF licensing (`C-LIC-01`) | **BLOCKED** | `pymupdf==2.1` (`AGPLv3` / Artifex Commercial License) — owner/legal decision required |
| Corpus provenance | **UNVERIFIED** | `DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` (5×) & `screenshots/` (21 PNGs, 0 manifests) unverified |
| Deeptiman A7 scope | **BLOCKED** | `origin/Deeptiman` (`4a19054`) marks A7 `IN PROGRESS`; excluded |
| Remote CI | **BLOCKED** | `HTTP 422: Actions has been disabled for this repository` |
| Documentation | **PASS** | Loops 1–10 reports & master log updated |
| PR review status | **BLOCKED** | PR #7 (`DRAFT`) & PR #115 (`DRAFT`) awaiting maintainer review |
