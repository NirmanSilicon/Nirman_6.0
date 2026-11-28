# DEEPTIMAN A6 — COMPLETE APPLICANT WORKFLOW QUALIFICATION REPORT

**Date:** 2026-11-29 (IST)
**Repository:** `https://github.com/Smarak-padhi/Nirman_6.0.git`
**Branch:** `Deeptiman`
**Starting SHA:** `375cbd7ade8649d70661939a3e3d7b7c4cacc4d7`
**Gate Zero Fast CI (A5):** [`46191366881`](https://github.com/Smarak-padhi/Nirman_6.0/actions/runs/46191366881) (`completed` / `success` on `375cbd7`)
**A6 E2E Qualification Commit:** `46044deaf46308fae845fa4bb11b976e8cab2fa8` (`test: add connected 6-step A6 workflow E2E integration test`)
**A6 Fast CI Run:** [`46191995925`](https://github.com/Smarak-padhi/Nirman_6.0/actions/runs/46191995925) (`Deeptiman Fast Engineering CI` on `46044de`)

---

## 1. Scope & Product Boundaries

DocuReady remains an **applicant-side preparation and review assistant**. It is **not** a government sanctioning authority, official eligibility oracle, legal adviser, automatic fraud verdict system, or portal-acceptance guarantee.

---

## 2. Architecture Operation Trace (6-Step Applicant Lifecycle)

1. **Start Application:** `apps/desktop/src/renderer/main.tsx` -> `preload.ts` (`startApplication`) -> `ipc.ts` (`workflow:start`) -> `SidecarManager.startApplication` -> `sidecar/docuready_sidecar.py` (`workflow_start`) -> `ApplicantWorkflowManager.start_application` (`src/docuready/workflow.py`).
2. **Select Scheme:** `renderer/main.tsx` -> `preload.ts` (`selectScheme`) -> `ipc.ts` (`workflow:select-scheme`) -> `SidecarManager.selectScheme` -> `workflow_select_scheme` -> `ApplicantWorkflowManager.select_scheme`.
3. **Add Documents (Secure Staging):** `renderer/main.tsx` -> `preload.ts` (`addWorkflowDocuments`) -> `ipc.ts` (`workflow:add-documents`) -> `WorkspaceManager.stageWorkflowDocuments(appId, documentIds)` (validates `appId` format, checks size/magic signature, copies into isolated staging dir, cleans up in `finally`) -> `SidecarManager.addWorkflowDocuments` -> `workflow_add_documents` (`_workspace_file_path()` containment check) -> `ApplicantWorkflowManager.add_documents`.
4. **Validate Documents:** `renderer/main.tsx` -> `preload.ts` (`validateWorkflowDocuments`) -> `ipc.ts` (`workflow:validate`) -> `SidecarManager.validateWorkflowDocuments` -> `workflow_validate` -> `ApplicantWorkflowManager.validate_documents` -> `AuditPipeline` / `PackExecutionEngine`.
5. **Execute Scheme:** `renderer/main.tsx` -> `preload.ts` (`executeWorkflowScheme`) -> `ipc.ts` (`workflow:execute`) -> `SidecarManager.executeWorkflowScheme` -> `workflow_execute` -> `ApplicantWorkflowManager.execute_scheme` -> `AuditPipeline` / `PackExecutionEngine`.
6. **Retrieve Session & Expiry:** `renderer/main.tsx` -> `preload.ts` (`getWorkflowSession`) -> `ipc.ts` (`workflow:get-session`) -> `SidecarManager.getWorkflowSession` -> `workflow_get_session` -> `ApplicantWorkflowManager.get_session`. On sidecar restart, `KeyError` maps to `SESSION_EXPIRED` in `docuready_sidecar.py:430-442`, and `renderer/main.tsx:322,346` resets session/audit state to `NO_APPLICATION`.

---

## 3. Six-Step Lifecycle & Session/Restart Verification (`apps/desktop/tests/a6_workflow_e2e.test.ts`)

Added connected E2E integration test (`a6_workflow_e2e.test.ts`, included in `npm run test:fast`) exercising `WorkspaceManager` + `SidecarManager` + `sidecar/docuready_sidecar.py` + `ApplicantWorkflowManager` + `PackExecutionEngine`:
- **Step 1 (Start Application):** **PASS** — `odisha.subhadra` creates `app-[a-f0-9]{12}` in `SCHEME_SELECTED`; unsupported scheme rejects.
- **Step 2 (Select Scheme):** **PASS** — switches to `generic.demo`; unsupported scheme fails closed without mutating session.
- **Step 3 (Secure Add/Stage Documents):** **PASS** — `stageWorkflowDocuments` copies PDFs into managed workspace, rejects malformed `appId`, `_workspace_file_path` rejects arbitrary external paths, `staged.cleanup()` deletes temporary staging dir while preserving `synthetic_data/pkt_01_clean`.
- **Step 4 (Validate Documents):** **PASS** — populates `slot_statuses` and transitions to `REVIEW_REQUIRED` / `VALIDATED`.
- **Step 5 (Execute Scheme):** **PASS** — executes `generic.demo` via `PackExecutionEngine`, returning `overall_status: "NEEDS_CHECKS"`, `readiness_score: 70`, `stage: "REVIEW_REQUIRED"`.
- **Step 6 (Retrieve Session & Restart `SESSION_EXPIRED`):** **PASS** — retrieves active session while alive; after `sidecar.shutdown()` + `sidecar.start()`, rejects with `expired|not found` (`SESSION_EXPIRED`), never returning stale in-memory state.

---

## 4. Focused Test & CI Evidence

- **Python Focused Suite (`tests/test_a6_applicant_workflow.py`, `test_loop08_desktop_workflow_integrity.py`, `test_desktop_sidecar_protocol.py`, `test_a4_pack_default_pipeline.py`, `test_a5_document_slots.py`, `test_package_contract.py`):** **`48 passed in 55.19s`** (exit `0`).
- **Desktop TypeScript (`npm run lint:types` + strict `tsc --noEmit` on `tests/a6_workflow_e2e.test.ts`):** **0 errors** (exit `0`).
- **Desktop `a6_workflow_e2e.test.ts`:** **`1 passed, 0 failed`** (`16238.60 ms`, exit `0`).
- **Desktop `npm run test:fast` (12 files):** **`33 passed, 0 failed`** (`18893.97 ms`, exit `0`).
- **Fast Engineering CI (Run [`46191995925`](https://github.com/Smarak-padhi/Nirman_6.0/actions/runs/46191995925) on `46044de`):** Python Tier 1 suite, `npm ci`, `lint:types`, and `test:fast` (incl. `a6_workflow_e2e.test.ts`) all **`success`**.
- **Windows Tier 2 Release Qualification (`windows-release-qualification.yml`):** **NOT RUN** on `46044de` because `gh` CLI is unauthenticated (`gh auth login` required to trigger `workflow_dispatch`).

---

## 5. Final A6 Status & Protected Ownership

- **A6 Status:** **`IMPLEMENTED — NOT VERIFIED`** — All 6 connected workflow steps, secure staging, `SESSION_EXPIRED` restart handling, focused Python/desktop suites, and Fast Engineering CI (`46191995925`) passed, but Windows Tier 2 `Windows Desktop Release Qualification` (`workflow_dispatch` on `Deeptiman`) could not be triggered without authenticated GitHub credentials.
- **Protected Ownership Preserved:** A1–A5 remain `VERIFIED`; A7/A8 remain `IN PROGRESS`; `src/docuready/normalize/field_utils.py` (untracked, SHA-256 `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855`), `week2/validation-engine-migration`, `origin/algoryxz`, `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`, `eval/`, `synthetic_data/`, `tests/golden/legacy_v0/GOLDEN_BASELINE.json`, `LICENSING_DECISION.md`, and `PRIVACY_NETWORK_AUDIT.md` remain untouched.
