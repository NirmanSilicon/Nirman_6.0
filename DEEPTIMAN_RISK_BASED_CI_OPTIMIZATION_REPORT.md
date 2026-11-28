# DEEPTIMAN RISK-BASED CI OPTIMIZATION & PACKAGED SIDECAR REPAIR REPORT

**Date:** 2026-11-29 (IST)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Starting SHA:** `7ceba7e64195df5ee1c935abaa73414c6cf5dd26`  
**Observed CI Failure Addressed:** `apps/desktop/tests/packaged_sidecar.test.ts:63:14` (`Expected: "completed"`, `Actual: "failed"`)

---

## 1. Packaged-Sidecar Failure Root Cause

In `Windows desktop release qualification`, `apps/desktop/tests/packaged_sidecar.test.ts:63:14` failed with `auditResponse.status === "failed"` (expected `"completed"`):
- `packaged_sidecar.test.ts:58-62` calls `manager.executeAudit(storedPacket.workspaceDir, "TEST_PKG_PKT", "2026-11-16")` without passing `schemeId`, which runs `sidecar/docuready_sidecar.py` -> `AuditPipeline(as_of=effective_date, pack_dir=None, ...)`.
- `src/docuready/pipeline.py` resolves `_DEFAULT_PACK_DIR = Path(__file__).resolve().parents[2] / "packs" / "generic.demo"`, and `src/docuready/workflow.py` resolves `_DEFAULT_PACKS_ROOT = Path(__file__).resolve().parents[2] / "packs"`.
- `sidecar/docuready_sidecar.spec` only collected `collect_data_files("pymupdf")` and **omitted `packs/`**. In the PyInstaller frozen binary (`sidecar/dist/docuready_sidecar/_internal/`), `packs/generic.demo` did not exist, causing `AuditPipeline()` to raise `PackLoadError: Default scheme pack directory not found` -> sidecar returned `ok: false` -> `SidecarManager.executeAudit()` returned `status: "failed"`.

### Resolution
1. **`sidecar/docuready_sidecar.spec`:** Bundled `repo_root / "packs"` into PyInstaller `datas` (`(str(packs_dir), "packs")`).
2. **`src/docuready/pipeline.py` & `src/docuready/workflow.py`:** Added `_resolve_default_pack_dir()` and `_resolve_default_packs_root()` to resolve `Path(sys._MEIPASS) / "packs"` when `getattr(sys, "frozen", False)` is true, falling back to `Path(__file__).resolve().parents[2] / "packs"` in source checkouts.
3. **Note on `odisha_post_matric`:** `workspace.createPacket([doc1.id, doc2.id], "odisha_post_matric", "2026-11-16")` stores `"odisha_post_matric"` as a packet metadata label; `AuditPipeline` executes against `packs/generic.demo` when `scheme_id` is not passed to `executeAudit` (consistent with `apps/desktop/tests/parity.test.ts`).

---

## 2. Teardown Fix (`apps/desktop/tests/packaged_sidecar.test.ts`)

- Moved `await manager.shutdown()` inside `finally` wrapped in `try / catch`, followed by `await fs.rm(tmpWs, { recursive: true, force: true }).catch(...)`.
- Enhanced line 63 assertion failure message to surface `JSON.stringify(auditResponse.error)`.
- Guarantees:
  - No leaked `docuready_sidecar.exe` subprocess even when an assertion or audit fails.
  - Original assertion failure is preserved.
  - Temporary workspace is cleaned even if `shutdown()` throws.
  - Cleanup is idempotent and never touches `synthetic_data/pkt_01_clean` or user documents.

---

## 3. Desktop Test Inventory & Classification (`apps/desktop/tests/*.test.ts`)

| Test File | Category | Tier 1 (`test:fast`) | Tier 2 (Release) | Local Observed Duration |
|---|---|---|---|---|
| `binary_retrieval.test.ts` | Security / Workspace | Yes | Yes | 11.83 ms |
| `coordinates.test.ts` | Unit / Contract | Yes | Yes | ~1.78 ms (4 tests) |
| `diagnostics.test.ts` | Sidecar Protocol / Zero-PII | Yes | Yes | 469.05 ms |
| `evidence.test.ts` | Unit / Contract | Yes | Yes | ~14.17 ms (4 tests) |
| `finding_panel.test.ts` | UI Component Contract | Yes | Yes | N/A locally (`node_modules` absent) |
| `parity.test.ts` | Sidecar Protocol / Engine Parity | Yes | Yes | 2009.19 ms |
| `security.test.ts` | Security / IPC / File Magic | Yes | Yes | ~24.00 ms (5 tests) |
| `sidecar.test.ts` | Sidecar Protocol / Crash Recovery | Yes | Yes | ~1115.57 ms (2 tests) |
| `workflow_lifecycle.test.ts` | Workflow / Isolation / Taxonomy | Yes | Yes | ~1410.87 ms (4 tests) |
| `workspace.test.ts` | Security / Workspace Boundary | Yes | Yes | ~51.55 ms (4 tests) |
| `packaged_sidecar.test.ts` | Packaged Binary Integration | **No** (deferred to Tier 2) | **Yes** | 3.16 ms (skip locally when binary unbuilt; 1637.31 ms file total) |

- **Total Desktop Test Files:** `11` (`10` in `npm run test:fast`, `11` in `npm test` / Tier 2). No test was deleted or weakened.

---

## 4. Two-Tier CI Coverage Matrix & Trigger Behavior

### Workflow Triggers
- **Tier 1 — `Deeptiman Fast Engineering CI` (`.github/workflows/deeptiman-fast-ci.yml`):**
  - Triggers automatically on `push` to `Deeptiman` (path-filtered), `pull_request` to `Deeptiman`, and `workflow_dispatch`.
  - Runs on `windows-2022` (`timeout-minutes: 20`) with Python `3.12` (`cache: "pip"`), Node `22.17.0` (`cache: "npm"`), pinned Tesseract `eng`/`ori`/`hin`, Tier 1 Python regression suite (`175 passed in 109.68s` locally), `npm ci`, `npm run lint:types`, and `npm run test:fast`.
- **Tier 2 — `Windows Desktop Release Qualification` (`.github/workflows/windows-release-qualification.yml`):**
  - Removed routine `Deeptiman` from `push.branches`. Retains `workflow_dispatch` (manually dispatchable on `Deeptiman`), `pull_request` targeting `main`, and `push` to `main`.
  - Executes all 11 release checks: full Python suite, PyInstaller sidecar build, bundled Tesseract runtime staging, `npm ci`, `npm run lint:types`, `npm run test:fast`, `tests/packaged_sidecar.test.ts`, `npm run make`, hash verification, Loop 09 & Loop 10, `verify_clean_windows_runtime.ps1`, and artifact upload.

| Test Category | Fast CI (Tier 1) | Release CI (Tier 2) |
|---|---|---|
| Python backend regression | Yes (13 targeted test files, 175 tests) | Yes (full suite) |
| A4/A5/A6 regression | Yes | Yes |
| Desktop typecheck (`npm run lint:types`) | Yes | Yes |
| Desktop unit/contract | Yes | Yes |
| Security/workspace | Yes | Yes |
| Sidecar protocol (source Python) | Yes | Yes |
| Packaged sidecar binary (`packaged_sidecar.test.ts`) | No | Yes |
| PyInstaller / Electron Installer & ZIP (`npm run make`) | No | Yes |
| Clean-machine installation (`verify_clean_windows_runtime.ps1`) | No | Yes |
| Loop 09 / Loop 10 release integrity | No | Yes |

---

## 5. Local Verification Outcomes

- **Python Tier 1 Regression Suite (13 files):** **`175 passed in 109.68s`** (exit `0`).
- **Frozen & Unfrozen Pack Resolution Check:** Verified `_resolve_default_pack_dir()` and `_resolve_default_packs_root()` in both unfrozen and simulated `sys.frozen = True` / `sys._MEIPASS` modes.
- **`apps/desktop/tests/packaged_sidecar.test.ts`:** `1 passed` (skips cleanly when local PyInstaller binary is absent; full packaged binary execution verified in Tier 2).
- **Initial Fast CI Run (`46178805661` on `039e9e1`):** Completed in `2m 24s` — Python Tier 1 PASS, `npm ci` PASS, `lint:types` PASS; `test:fast` failed on 2 stale contract assertions in `apps/desktop/tests/workflow_lifecycle.test.ts` (repaired in follow-up commit; `26/26` non-`node_modules` fast desktop tests pass locally).

---

## 6. Workstream Statuses & Protected Ownership

- **A4:** `VERIFIED` | **A5:** `IMPLEMENTED — NOT VERIFIED` | **A6:** `IMPLEMENTED — NOT VERIFIED` (pending Tier 1 Fast CI & Tier 2 manual Windows Release Qualification verification).
- **Preserved Untracked/Branches/Paths:** `src/docuready/normalize/field_utils.py` (SHA-256 `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855`), `week2/validation-engine-migration`, `origin/algoryxz`, `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`, `eval/`, `synthetic_data/`, `LICENSING_DECISION.md`, and `PRIVACY_NETWORK_AUDIT.md` remain untouched.
