# DEEPTIMAN A6 APPLICANT WORKFLOW IMPLEMENTATION REPORT

**Work Package:** Lane A / A6 — Complete Applicant Workflow  
**Author:** Antigravity (for Deeptiman — Lane A: Engineering)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Date:** 2026-11-28 (IST)

---

## 1. Workflow Architecture & State Transitions

Implemented `src/docuready/workflow.py` (`ApplicantWorkflowManager`, `WorkflowStage`, `SchemeMetadata`, `ApplicantSessionState`):
- **States (`WorkflowStage`):** `NO_APPLICATION` → `APPLICATION_INITIALIZED` → `SCHEME_SELECTED` → `DOCUMENTS_BEING_ADDED` → `READY_FOR_VALIDATION` → `VALIDATED` → `EXECUTING_SCHEME` → `RESULTS_AVAILABLE` / `REVIEW_REQUIRED` / `RECOVERABLE_ERROR`.
- **Scheme Metadata:** `list_available_schemes()` and `get_scheme_metadata()` load real packs from `packs/` (`generic.demo`, `odisha.subhadra`), preserving `odisha.subhadra` `ration_card` `required: false` and failing closed (`ValueError`) on unknown `scheme_id`.
- **Upload & Validation:** `add_documents()` validates existence, `.pdf`/`.png`/`.jpg`/`.jpeg` extension, non-empty size, and `<= 50MB`, returning `accepted`/`rejected` without corrupting existing staged documents. `validate_documents()` and `execute_scheme()` run `AuditPipeline` (`PackExecutionEngine`) with A5 `slot_statuses` and redacted `audit_result`.
- **Cross-Application Isolation & Error Recovery:** Sessions are isolated by `app_id`; failed operations transition to `RECOVERABLE_ERROR` while preserving staged documents.

---

## 2. Sidecar, IPC, Preload & Desktop UI Contracts

- **`sidecar/docuready_sidecar.py`:**
  - Added `list_schemes`, `get_scheme`, `workflow_start`, `workflow_select_scheme`, `workflow_add_documents` (enforcing `_workspace_file_path` inside `DOCUREADY_WORKSPACE_ROOT`), `workflow_validate`, and `workflow_execute`.
  - Updated `audit_packet` to resolve `params.get("scheme_id")` via `resolve_scheme_pack_dir()` (failing closed on unknown `scheme_id`).
- **`apps/desktop/src/shared/types.ts`:** Added `WorkflowStage`, `SchemeSlotInfo`, `SchemeMetadata`, and `DocuReadyBridge.listSchemes()`.
- **`apps/desktop/src/main/sidecar.ts`, `ipc.ts`, `preload.ts`:** Passed `packet.schemeId` into `executeAudit()`, registered `schemes:list` IPC handler, and defaulted `schemeId` to `"generic.demo"`.
- **`apps/desktop/src/renderer/main.tsx`:** Loads schemes from `window.docureadyDesktop.listSchemes()`, renders backend-driven scheme options and pre/post-audit slot checklists (`<DocumentNav />`), displays `WorkflowStage`, and invalidates stale audit results on scheme switch.

---

## 3. Baseline Preservation & A7 Deferrals

- **A4:** Remains `VERIFIED`.
- **A5:** Remains `IMPLEMENTED — NOT VERIFIED` (frontend `tsc --noEmit`, Vite build, and React rendering unverified locally due to absent `apps/desktop/node_modules`).
- **A7 Deferrals (Explicitly Excluded from A6):** Document replacement version history, prior-version `replaces` / `SUPERSEDED` invalidation, per-slot replacement UI/IPC flow, and report-regeneration lifecycle.

---

## 4. Test Results

- **Focused A6 + A5 + A4 + Sidecar Regression Suite (`tests/test_a6_applicant_workflow.py`, `tests/test_a5_document_slots.py`, `tests/test_a4_pack_default_pipeline.py`, `tests/test_slot_validation.py`, `tests/test_subhadra_pack.py`, `tests/test_pack_engine.py`, `tests/test_desktop_sidecar_protocol.py`, `tests/test_loop08_desktop_workflow_integrity.py`):** **`159 passed in 66.86s`** (exit `0`).
- **Pure-TS Desktop Unit Tests (`node --experimental-strip-types --test tests/coordinates.test.ts tests/evidence.test.ts tests/security.test.ts tests/workspace.test.ts`):** **`15 passed, 0 failed`** (`284.50ms`, exit `0`).
- **Full Python Suite:** Not re-run after A6 (prior A5 baseline: `1001 passed, 15 failed, 22 skipped, 1 warning`, exit `1`, due to 14 missing local `hin`/`ori` tessdata files + 1 transient Loop 02 load flake).
- **Not Run Locally:** `npm run lint:types` (`tsc --noEmit`), Vite production build, and React component rendering (`apps/desktop/node_modules` absent).

---

## 5. Final A6 Status

- **`IMPLEMENTED — NOT VERIFIED`**: Backend, sidecar, and pure-TS contracts are verified; React/Electron rendering, `tsc --noEmit`, and Vite build remain unverified locally until `apps/desktop/node_modules` is installed in CI / local dev.
