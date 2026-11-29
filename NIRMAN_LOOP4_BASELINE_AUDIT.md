# NIRMAN 6.0 — Loop 4 Baseline Audit

**Date:** 2026-11-29T07:31 IST  
**Active Branch:** `integration/final-release-stabilization`  
**Starting HEAD:** `23172c156e940c30e332a360c731242edc7e2df6` (matches expected `23172c156e940c30e332a360c731242edc7e2df6`)  
**Working Tree:** Clean (`## integration/final-release-stabilization...origin/integration/final-release-stabilization`)  

## Remotes
- `origin`: `https://github.com/Smarak-padhi/Nirman_6.0.git`
- `docuready-source`: `C:\Users\smara\Desktop\DOCUREADY-wt-check-modes` (local reference)
- Upstream verified: `https://github.com/NirmanSilicon/Nirman_6.0.git` (`algoryxz` at `06c65b4ad83a4aa250711d3e85d842264c29bb1e`)

## Merge Base & PR #115 State
- **Upstream `algoryxz` SHA:** `06c65b4ad83a4aa250711d3e85d842264c29bb1e`
- **Merge Base (`git merge-base 06c65b4 HEAD`):** `06c65b4ad83a4aa250711d3e85d842264c29bb1e` (direct ancestor, 0 commits behind)
- **PR #115:** https://github.com/NirmanSilicon/Nirman_6.0/pull/115
  - `state`: `OPEN`
  - `isDraft`: `true`
  - `mergeable`: `MERGEABLE`
  - `headRefName`: `integration/final-release-stabilization` (`headRefOid`: `23172c156e940c30e332a360c731242edc7e2df6`)
  - `baseRefName`: `algoryxz`
  - **PR Hygiene Finding:** Initial PR body had PowerShell backtick-escaping artifacts (`\\integration/final-release-stabilization\\`, `\\^Gbc95e3\\`) that must be rewritten cleanly via `--body-file`.
