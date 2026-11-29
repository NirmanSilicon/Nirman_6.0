# NIRMAN 6.0 — Final Branch Audit & Consolidation Plan

**Source Repository:** `https://github.com/Smarak-padhi/Nirman_6.0`  
**Source Stabilization Target:** `algoryxz` (`abc95e3bcd089ab37adfbc52ddd0611e54efff47`)  
**Integration Branch:** `integration/final-release-stabilization` (branched from `origin/algoryxz` at `abc95e3`)  
**Upstream Target:** `https://github.com/NirmanSilicon/Nirman_6.0` (`algoryxz` at `06c65b4ad83a4aa250711d3e85d842264c29bb1e`)  

---

## Phase 0 — Repository & PR Discovery

- **Upstream vs. Source `algoryxz`:** `NirmanSilicon/Nirman_6.0:algoryxz` (`06c65b4`) is a direct ancestor of `Smarak-padhi/Nirman_6.0:algoryxz` (`abc95e3`). Source `algoryxz` is **55 commits ahead, 0 behind** upstream `algoryxz`.
- **CI Workflows on `algoryxz`:** `.github/workflows/deeptiman-fast-ci.yml`, `.github/workflows/tests.yml`, `.github/workflows/windows-release-qualification.yml`.
- **Open / Merged Pull Requests on `Smarak-padhi/Nirman_6.0`:**
  - **PR #1** (`OPEN`, `feat/susmita-site-redesign` → `Deeptiman`): Site redesign commits already present in `algoryxz` (`ahead=0`).
  - **PR #2** (`MERGED`, `akriti` → `algoryxz`): Lane B evaluation & evidence package.
  - **PR #3** (`MERGED`, `Susmita` → `algoryxz`): S1 domain & evidence UX specs.
  - **PR #4** (`MERGED`, `Deeptiman` → `algoryxz`): Initial Lane A source snapshot.
  - **PR #5** (`MERGED`, `integration/algoryxz-docs-20261129` → `algoryxz`): Reconciled README, integration plan, and status.
  - **PR #6** (`OPEN`, `feat/susmita-desktop-redesign` → `Deeptiman`): Desktop evidence workspace redesign (`ahead=1`).

---

## Phase 1 — Contributor Branch Audit Table (Relative to `origin/algoryxz` `abc95e3`)

| Branch | HEAD SHA | Ahead / Behind | Unique Commits & Main Contributions | Existing Checks / Status | Overlap / Conflicts | Decision |
|---|---|---:|---|---|---|---|
| `origin/algoryxz` | `abc95e3bcd089ab37adfbc52ddd0611e54efff47` | `0 / 0` | Principal integration base (55 commits ahead of upstream `algoryxz`, includes PRs #2, #3, #4, #5). | Baseline workflows present | — | **BASE** |
| `origin/akriti` | `f2bb9e03834841b0eea0560a3f1de023176d5426` | `0 / 47` | Lane B evaluation & governance handoffs. | PR #2 `MERGED` | Already in `algoryxz` | **EXCLUDE (Already Integrated)** |
| `origin/Susmita` | `9d9d84b649db16bc84b478851610ce7ba3e9a5af` | `0 / 53` | S1 domain & website evidence UX specs. | PR #3 `MERGED` | Already in `algoryxz` | **EXCLUDE (Already Integrated)** |
| `origin/integration/algoryxz-docs-20261129` | `1f618f414718c9be4627424d9a31efa703abc28a` | `0 / 49` | Reconciled project status & blockers. | PR #5 `MERGED` | Already in `algoryxz` | **EXCLUDE (Already Integrated)** |
| `origin/feat/susmita-site-redesign` | `7584baa3b67419149f74284f8749a72f527d9db5` | `0 / 40` | Motion-driven public website experience. | PR #1 `OPEN` (vs `Deeptiman`) | Already in `algoryxz` (`ahead=0`) | **EXCLUDE (Already Integrated)** |
| `origin/feat/susmita-desktop-redesign` | `eeb57d97412ba5ed040f25f3f96b316916a9cd19` | `1 / 42` | `eeb57d9`: Desktop renderer redesign (`DocumentNav.tsx`, `EvidenceViewer.tsx`, `FindingPanel.tsx`, `main.tsx`, `styles.css`). | PR #6 `OPEN` (vs `Deeptiman`) | Overlaps `main.tsx`, `styles.css`, `FindingPanel.tsx` with `Smarak` & `Deeptiman` | **INTEGRATE CAREFULLY (Reconcile UI)** |
| `origin/Smarak` | `baa401c35b3ee716ca5edde05994073d9b6aa0db` | `12 / 56` | Loop 1–3 consolidated DocuReady × NIRMAN: PR #103 (B1–B7/A7, security), PR #104 (3-mode intake), Evidence Explorer nav, Batch Workspace, Scheme Governance, 3-perspective reports, Indic OCR Eval. | Python `1,098 passed, 16 skipped, 3 failed` (unbuilt pkg); Desktop `52/52 passed`, `tsc` 0 | Branched from `main` (`dc26fa7`) with snapshot import of `algoryxz`; overlaps `sidecar/`, `apps/desktop/`, `src/docuready/` | **INTEGRATE (Preserve `algoryxz` history)** |
| `origin/Deeptiman` | `4a1905455bd46ee86ae200e315c1802597b1a3f6` | `9 / 23` | A6 tests + Loop 09/10 separation + A7 Phases 1–3 (`workflow.py`, `DocumentReplacementPanel.tsx`, DTO hardening, session boundary validation). | `npm test`: `46 passed`, `tsc` 0, `vite build` pass; `DEEPTIMAN_A7_PHASE3_SESSION_BOUNDARY_REPORT.md` states **`IN PROGRESS`** | Overlaps `apps/desktop/src/shared/types.ts`, `sidecar.ts`, `ipc.ts`, `main.tsx`, `sidecar/docuready_sidecar.py` with `Smarak` | **HOLD — WAIT FOR COMPLETION SIGNAL** |

---

## Phase 2 — Dependency-Aware Consolidation Plan

1. **Base:** `integration/final-release-stabilization` created from `origin/algoryxz` (`abc95e3`).
2. **Step 1 (Wait / Gate):** Hold `origin/Deeptiman` (`4a19054`) until explicit completion signal because `DEEPTIMAN_A7_PHASE3_SESSION_BOUNDARY_REPORT.md` marks A7 `IN PROGRESS`.
3. **Step 2 (Smarak Consolidation):** Merge/reconcile `origin/Smarak` (`baa401c`) into `integration/final-release-stabilization`, preserving `algoryxz`'s 55-commit history and all contributor docs/tests, and bringing in Loop 1–3 backend, security, 3-mode intake, governance, batch workspace, 3-perspective reporting, and Evidence Explorer improvements.
4. **Step 3 (Susmita Desktop Redesign):** Merge `origin/feat/susmita-desktop-redesign` (`eeb57d9`), reconciling `DocumentNav.tsx`, `EvidenceViewer.tsx`, `FindingPanel.tsx`, `main.tsx`, and `styles.css` so both the redesign aesthetics and Loop 1–3 / 3-mode / Evidence Explorer features work together.
5. **Step 4 (Deeptiman Final Integration — After Completion Signal):** Re-fetch `origin/Deeptiman`, re-audit any new commits, merge into `integration/final-release-stabilization`, and reconcile A7 Phase 1–3 (`workflow.py`, `DocumentReplacementPanel.tsx`, DTO hardening, session boundary validation) with `Smarak`'s `pipeline.py` / `audit_history.py` / `ResultsExperience.tsx`.
6. **Step 5 (Full Verification & Release Audit):** Run full Python `pytest`, Desktop `tsc --noEmit`, `npm test`, Vite production build, packaging build & integrity checks (if feasible), security/licensing audit (`C-LIC-01`), and complete Phase 3–8 deliverables before targeting `Smarak-padhi/Nirman_6.0:algoryxz` and preparing the upstream PR to `NirmanSilicon/Nirman_6.0:algoryxz`.
