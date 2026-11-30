# NIRMAN 6.0 — Loop 10 Upstream PR #115 Status

- **URL:** https://github.com/NirmanSilicon/Nirman_6.0/pull/115
- **State:** `OPEN`, `isDraft: true`, `mergeable: MERGEABLE`
- **Base:** `NirmanSilicon/Nirman_6.0:algoryxz` (`06c65b4ad83a4aa250711d3e85d842264c29bb1e`)
- **Head:** `Smarak-padhi/Nirman_6.0:integration/final-release-stabilization` (`fbeaf298121d0d09645a57a06a03750e06334fc8`)
- **Delta vs. `Smarak`:** PR #115 points to `fbeaf29` (prior to Loop 6–10 `1,182/1,182` Python repair and clean `npm ci`).
- **Synchronization Strategy:**
  1. Do not push directly to `NirmanSilicon/Nirman_6.0` or merge/close PR #115.
  2. Once maintainers review and merge fork PR #7 (`Smarak` → `Smarak-padhi/Nirman_6.0:algoryxz`), merge `Smarak-padhi/Nirman_6.0:algoryxz` into `Smarak-padhi/Nirman_6.0:integration/final-release-stabilization` so PR #115 updates cleanly without force-push.
