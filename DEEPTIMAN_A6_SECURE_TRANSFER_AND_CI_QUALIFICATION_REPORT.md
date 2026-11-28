# DEEPTIMAN A6 SECURE TRANSFER & CI QUALIFICATION REPORT

**Work Package:** Lane A / A6 — Secure Document Transfer, Regression Recovery & CI Qualification  
**Author:** Antigravity (for Deeptiman — Lane A: Engineering)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Date:** 2026-11-28 (IST)

---

## 1. Confirmed Cause of Document-Transfer Issue & Secure Architecture

- **Confirmed Defect:** `workflow:add-documents` in `apps/desktop/src/main/ipc.ts` previously passed `stored.originalPath` directly to `sidecarManager.addWorkflowDocuments(appId, filePaths)`, which `_workspace_file_path()` in `sidecar/docuready_sidecar.py` rejected whenever the user-selected file was outside `DOCUREADY_WORKSPACE_ROOT`.
- **Secure Transfer Fix (`apps/desktop/src/main/workspace.ts`, `ipc.ts`):**
  1. Renderer passes only opaque `documentIds` and `appId` (`validateAppId` enforces `/^app-[a-f0-9]{12}$/`).
  2. `WorkspaceManager.stageWorkflowDocuments()` resolves `workspaceRoot` and each `originalPath` via `fs.realpath`, revalidates `validateFileSize()` and `validateFileSignature()`, assigns collision-safe filenames (`${base}_${doc.id}${ext}`), and copies files into a temporary staging folder inside `workspaceRoot`.
  3. Sidecar receives only staged paths inside `DOCUREADY_WORKSPACE_ROOT`; `_workspace_file_path()` continues enforcing the workspace-root + symlink boundary (`Path.resolve(strict=True)` + `is_relative_to(root)`).
  4. `ipc.ts` cleans up the temporary staging folder in `finally { await staged.cleanup(); }` without touching original user files or accepted session copies.

---

## 2. Session-Expiry Behavior

- `ApplicantWorkflowManager` uses an in-memory `_sessions` dictionary and temporary workspace (no persistent PII storage).
- `sidecar/docuready_sidecar.py` returns structured `error.code == "SESSION_EXPIRED"` on `KeyError`.
- `apps/desktop/src/renderer/main.tsx` clears `appSession` and stale `auditResult`, transitions to `NO_APPLICATION`, and allows the applicant to start a new session cleanly.

---

## 3. Loop 08 Subprocess Timeout Resolution

- **Root Cause:** `src/docuready/__init__.py` eagerly imported `docuready.pipeline.AuditPipeline` (pulling in `pymupdf`, `cv2`, `numpy`, `PIL`, `pydantic` on every `from docuready import __version__` in `docuready_sidecar.py`), pushing cold-start subprocess latency over the 15s `test_loop08_desktop_workflow_integrity.py` timeout.
- **Fix:** Converted `AuditPipeline` export in `src/docuready/__init__.py` to PEP 562 `__getattr__`, preserving `from docuready import AuditPipeline` while keeping sidecar startup fast.
- **Result:** All 4 Loop 08 tests now pass inside the 8-file suite (`159 passed in 38.56s`, exit `0`).

---

## 4. Exact Test Commands & Results

- **8-File Python Suite (`pytest -p no:cacheprovider tests/test_a6_applicant_workflow.py tests/test_a5_document_slots.py tests/test_a4_pack_default_pipeline.py tests/test_slot_validation.py tests/test_subhadra_pack.py tests/test_pack_engine.py tests/test_desktop_sidecar_protocol.py tests/test_loop08_desktop_workflow_integrity.py -q --tb=short`):** **`159 passed in 38.56s`** (exit `0`).
- **Pure-TS Desktop Unit Tests (`node --experimental-strip-types --test tests/coordinates.test.ts tests/evidence.test.ts tests/security.test.ts tests/workspace.test.ts`):** **`16 passed, 0 failed`** (exit `0` after cleanup of `workspace.test.ts`).

---

## 5. Windows CI Qualification Status

- **Local `gh` CLI Status:** Installed (`gh.exe`), but **not authenticated** (`gh auth status`: "You are not logged into any GitHub hosts"), so automated dispatch could not be executed from this shell.
- **Manual GitHub Actions UI Procedure (`windows-release-qualification.yml`):**
  1. Open `https://github.com/Smarak-padhi/Nirman_6.0`
  2. Open **Actions**
  3. Select **Windows desktop release qualification**
  4. Click **Run workflow**
  5. Select branch **`Deeptiman`**
  6. Run the workflow and verify Python tests, `npm ci`, `npm run lint:types`, `npm test`, Installer/ZIP build, and clean-machine verification.

---

## 6. Workstream Statuses, Protected Ownership & A7 Deferrals

- **A4:** **`VERIFIED`**
- **A5:** **`IMPLEMENTED — NOT VERIFIED`** (pending Windows CI `node_modules` / `tsc` / Vite / React checks)
- **A6:** **`IMPLEMENTED — NOT VERIFIED`** (backend, secure transfer, all 6 operations, Loop 08, and pure-TS tests pass; pending Windows CI `tsc` / Vite / React checks)
- **Protected Paths:** `eval/`, `synthetic_data/`, `LICENSING_DECISION.md`, `PRIVACY_NETWORK_AUDIT.md`, `C:\Users\AYUSH\OneDrive\Desktop\DocuReady` (`9f57bb8`), and `origin/algoryxz` (`715314c`) remain untouched.
- **A7 Deferred Scope:** Replacement version history, `replaces` / `SUPERSEDED` invalidation, per-slot replacement UI/IPC flow, and report regeneration after replacement.
