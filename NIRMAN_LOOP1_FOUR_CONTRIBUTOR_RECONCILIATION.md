# NIRMAN 6.0 — Loop 1 Four-Contributor Reconciliation

**Date:** 2026-11-29T07:46 IST  
**Working Branch:** `Smarak` (`f3c26688748467018bd484618b436dffc830b9fe`)  
**Target Shared Branch:** `algoryxz` (`abc95e3bcd089ab37adfbc52ddd0611e54efff47`)  

---

## 1. Live Branch Inventory (`Smarak-padhi/Nirman_6.0`)

| Branch | Live SHA | vs `algoryxz` (alg / branch) | vs `Smarak` (sm / branch) | Status |
|---|---|---:|---:|---|
| `origin/algoryxz` | `abc95e3bcd089ab37adfbc52ddd0611e54efff47` | `0 / 0` | `13 / 56` | Target baseline |
| `origin/Smarak` | `f3c26688748467018bd484618b436dffc830b9fe` | `56 / 13` | `0 / 0` | Active working branch |
| `origin/Deeptiman` | `4a1905455bd46ee86ae200e315c1802597b1a3f6` | `23 / 9` | `13 / 42` | Diverged (A7 `IN PROGRESS`) |
| `origin/Susmita` | `9d9d84b649db16bc84b478851610ce7ba3e9a5af` | `53 / 0` | `13 / 3` | Ancestor of `algoryxz` |
| `origin/akriti` | `f2bb9e03834841b0eea0560a3f1de023176d5426` | `47 / 0` | `13 / 9` | Ancestor of `algoryxz` |
| `origin/feat/susmita-desktop-redesign` | `eeb57d97412ba5ed040f25f3f96b316916a9cd19` | `42 / 1` | `13 / 15` | 1 unique commit (`eeb57d9`) |
| `origin/feat/susmita-site-redesign` | `7584baa3b67419149f74284f8749a72f527d9db5` | `40 / 0` | `13 / 16` | Ancestor of `algoryxz` |
| `origin/integration/final-release-stabilization` | `fbeaf298121d0d09645a57a06a03750e06334fc8` | `0 / 23` | `1 / 67` | Prior consolidated branch |

---

## 2. Live Pull Request Verification (`Smarak-padhi/Nirman_6.0`)

| PR # | Title | State | Head (`SHA`) | Base | Merge Commit | Included in `algoryxz`? |
|---:|---|---|---|---|---|---|
| #1 | NIRMAN 6.0 — Public Website Redesign | `OPEN` | `feat/susmita-site-redesign` (`7584baa`) | `Deeptiman` | `null` | Yes (`ahead=0` vs `algoryxz`) |
| #2 | docs(lane-b): integrate independent evaluation and evidence package | `MERGED` | `akriti` (`f2bb9e0`) | `algoryxz` | `c12dd04726ad7563ca31895ef21c11fb0f495b65` | Yes |
| #3 | docs: add Susmita's S1 domain and evidence UX specifications | `MERGED` | `Susmita` (`9d9d84b`) | `algoryxz` | `38cb4ab1858bc983070d01cfbbc39adec5e4963c` | Yes |
| #4 | feat: integrate DocuReady Lane A source snapshot and engineering work | `MERGED` | `Deeptiman` (`73a2c29`) | `algoryxz` | `77fc60df61ec766237b5074340235b983bba07b6` | Yes (initial snapshot) |
| #5 | docs: reconcile DocuReady README, integration plan and project status | `MERGED` | `integration/algoryxz-docs-20261129` (`1f618f4`) | `algoryxz` | `01cae82f0812e1d9f7ea8b47c83a14fb1460d57a` | Yes |
| #6 | feat(desktop): review Susmita's evidence workspace redesign | `OPEN` | `feat/susmita-desktop-redesign` (`eeb57d9`) | `Deeptiman` | `null` | No (`1` commit ahead) |

---

## 3. Contributor Reconciliation Table

| Contributor | Unique Work (vs `algoryxz`) | Already Integrated | Outstanding / Incomplete | Conflicts / Dependencies | Recommended Disposition |
|---|---|---|---|---|---|
| **Smarak** | Loop 1–3 (`baa401c`) + `f3c2668`: PR #103/#104, Evidence Explorer nav, Batch Workspace, Scheme Governance, 3-perspective reporting, Indic Eval | Snapshot imported in `14c6d77`; reconciled on `integration/final-release-stabilization` | Reconcile `Smarak` with `algoryxz` A4/A5/A6/Subhadra/`packs/` and stale `INTEGRATION_PLAN.md`/`PROJECT_STATUS.md` | Overlaps `pipeline.py`, `models.py`, `enums.py`, `primitives.py`, `engine.py`, `exporter.py`, `docuready_sidecar.py`, `sidecar.ts`, `workspace.ts`, `types.ts` | **Integrate cleanly onto `Smarak`** |
| **Deeptiman** | `4a19054` (`9` commits ahead of `algoryxz`): A6 tests, Loop 09/10 separation, A7 Phases 1–3 (`workflow.py`, `DocumentReplacementPanel.tsx`, DTO/session validation) | PR #4 (`73a2c29`) + A4/A5/A6 baseline in `algoryxz` (`abc95e3`) | `DEEPTIMAN_A7_PHASE3_SESSION_BOUNDARY_REPORT.md` explicitly states **A7 remains `IN PROGRESS`** | Overlaps `types.ts`, `sidecar.ts`, `ipc.ts`, `main.tsx`, `docuready_sidecar.py`, `workflow.py` | **HOLD / EXCLUDE A7** until owner signals completion |
| **Akriti** | None (`0` commits ahead of `algoryxz`) | PR #2 (`f2bb9e0`, merged `c12dd04`) | Independent approval of final candidate SHA pending | None | **No duplicate import** |
| **Susmita** | `feat/susmita-desktop-redesign` (`eeb57d9`, `1` commit ahead): desktop UI redesign | `Susmita` (`9d9d84b`, PR #3) & `feat/susmita-site-redesign` (`7584baa`) already in `algoryxz` | Reconcile `eeb57d9` without dropping `DocumentNav.tsx` `slotStatuses` or `app-frame` multi-screen UX | Overlaps `DocumentNav.tsx`, `EvidenceViewer.tsx`, `FindingPanel.tsx`, `main.tsx`, `styles.css` | **Integrate `FindingPanel.tsx` & preserve `slotStatuses` + `app-frame`** |
