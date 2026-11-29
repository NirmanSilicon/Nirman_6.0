# NIRMAN 6.0 — Final Consolidation Report

**Source Repository:** `https://github.com/Smarak-padhi/Nirman_6.0`  
**Integration Branch:** `integration/final-release-stabilization`  
**Base Branch:** `origin/algoryxz` (`abc95e3bcd089ab37adfbc52ddd0611e54efff47`)  
**Upstream Target:** `https://github.com/NirmanSilicon/Nirman_6.0` (`algoryxz` at `06c65b4ad83a4aa250711d3e85d842264c29bb1e`)

---

## 1. Consolidated Branches

- **Integrated:**
  - `origin/Smarak` (`baa401c35b3ee716ca5edde05994073d9b6aa0db`) — Loop 1–3 DocuReady backend, 3-mode intake, Evidence Explorer navigation, Batch Workspace, Scheme Governance, 3-perspective reporting, and Indic OCR evaluation.
  - `origin/feat/susmita-desktop-redesign` (`eeb57d97412ba5ed040f25f3f96b316916a9cd19`) — Preserved clean merge on `FindingPanel.tsx` while retaining Loop 1–3 `app-frame` multi-screen architecture and `DocumentNav.tsx` canonical `slotStatuses`.
- **Already Integrated in `origin/algoryxz` (`ahead=0`):** `origin/akriti` (`f2bb9e0`), `origin/Susmita` (`9d9d84b`), `origin/integration/algoryxz-docs-20261129` (`1f618f4`), `origin/feat/susmita-site-redesign` (`7584baa`).
- **Intentionally Excluded (`IN PROGRESS`):** `origin/Deeptiman` (`4a1905455bd46ee86ae200e315c1802597b1a3f6`) — `DEEPTIMAN_A7_PHASE3_SESSION_BOUNDARY_REPORT.md` explicitly states `status remains IN PROGRESS`.

## 2. Key Reconciliation Commits

- `c2c0280`: `docs(audit): add Phase 0-2 final branch audit and consolidation plan`
- `eb25915`: `merge: integrate origin/Smarak (baa401c) Loop 1-3 into integration/final-release-stabilization`
- `13fdbe8`: `fix(consolidation): reconcile A6 workflow/slot_statuses/engine and TSX test hooks after Smarak merge`
- `3591a56`: `chore: remove leftover temp test mjs files`
- `5c2d711`: `merge: integrate feat/susmita-desktop-redesign (eeb57d9) preserving Loop 1-3 architecture`
- `ee3ae38`: `fix(consolidation): preserve canonical slotStatuses in DocumentNav.tsx after Susmita merge`
- `5c927ac`: `fix(consolidation): restore A4 pack-default pipeline, Subhadra/primitives fail-closed checks, list_schemes, and sidecar packs bundling`
- `e56a1bf`: `fix(consolidation): preserve legacy default validator mode and B5 temporal/numeric checks`
