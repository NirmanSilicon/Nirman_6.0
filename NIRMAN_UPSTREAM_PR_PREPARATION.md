# NIRMAN 6.0 — Upstream PR Preparation

**Source Head:** `Smarak-padhi/Nirman_6.0:integration/final-release-stabilization`  
**Upstream Base:** `NirmanSilicon/Nirman_6.0:algoryxz` (`06c65b4ad83a4aa250711d3e85d842264c29bb1e`)  

## Upstream Ancestry & Cleanliness Verification

- Confirmed `06c65b4ad83a4aa250711d3e85d842264c29bb1e` (`NirmanSilicon/Nirman_6.0:algoryxz`) is a direct ancestor of `integration/final-release-stabilization` (`git merge-base --is-ancestor` returned `True`).
- No unrelated history merge (`--allow-unrelated-histories`) is required or permitted.
- Generated artifacts (`sidecar/dist/`, `sidecar/build/`, `apps/desktop/out/`, `apps/desktop/.vite/`, `apps/desktop/node_modules/`) are gitignored and excluded from commits.
- `origin/Deeptiman` (`4a1905455bd46ee86ae200e315c1802597b1a3f6`) remains excluded because `DEEPTIMAN_A7_PHASE3_SESSION_BOUNDARY_REPORT.md` explicitly marks A7 as `IN PROGRESS`.

## Publication Policy

- Due to open external gates (`C-LIC-01` PyMuPDF AGPLv3 distribution clearance and unexecuted clean-machine Windows VM qualification), the upstream PR is prepared as a **DRAFT PR** (or clearly marked with open release gates) and **never auto-merged**.
