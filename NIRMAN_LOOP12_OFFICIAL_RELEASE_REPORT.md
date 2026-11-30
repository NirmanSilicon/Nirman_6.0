# NIRMAN 6.0 — Loop 12 Official Release Report

**Date:** 2026-11-29  
**Release Target:** `NirmanSilicon/Nirman_6.0:algoryxz` (Limited Hackathon Pre-release `v6.0.0-hackathon.1`)  

---

## Summary Record

1. **Final Tested Code SHA:** `8d16f8da3e8299497350385a220a764f9430493b` (`Smarak`)
2. **Final Python Test Result:** `1,197 passed, 0 failed, 0 skipped, 3 warnings in 409.36s (0:06:49)`
3. **Desktop Evidence (`8d16f8da3e8299497350385a220a764f9430493b`):** `npx tsc --noEmit` (`0` errors), `npm test` (`59 passed, 0 failed, 0 skipped`), live `DocuReady.exe` CDP QA (`10` screenshots, `0` horizontal overflow)
4. **Packaging Evidence (`8d16f8da3e8299497350385a220a764f9430493b`):** `npx vite build --config vite.renderer.config.ts` (`PASS`), `npm run package` (`PASS`)
5. **Official Upstream PR:** `https://github.com/NirmanSilicon/Nirman_6.0/pull/115` (updated from `Smarak-padhi:integration/final-release-stabilization`)
6. **Merge Commit SHA:** `N/A — BLOCKED ON UPSTREAM WRITE PERMISSIONS` (`Smarak-padhi` has `pull: true, push: false` on `NirmanSilicon/Nirman_6.0`)
7. **Official Upstream `algoryxz` HEAD:** `06c65b4ad83a4aa250711d3e85d842264c29bb1e`
8. **Version Tag:** `v6.0.0-hackathon.1` (prepared for upstream maintainer creation on merge commit)
9. **GitHub Release URL:** `N/A — BLOCKED ON UPSTREAM WRITE PERMISSIONS`
10. **Release Asset Checksums:** Recorded in `NIRMAN_LOOP12_RELEASE_ARTIFACT_MANIFEST.md` (binary attachment held pending `C-LIC-01` AGPLv3 source-offer verification)
11. **Remaining Deferred Limitations:**
    - PyMuPDF `C-LIC-01`: `DEFERRED — HACKATHON SCOPE` (`pymupdf==2.1`, AGPLv3/Commercial dual license)
    - Clean Windows VM qualification: `NOT RUN`
    - Corpus redistribution (`DOC_EXT_01_MOSPI_NADA_GUIDE.pdf`, legacy `screenshots/`): `UNVERIFIED` (not added in PR diff)
    - Deeptiman A7: `EXCLUDED — IN PROGRESS`
    - Upgrade qualification: `NOT APPLICABLE` (first release)
12. **Final Working Tree Status:** Clean on `Smarak`

---

## Required Upstream Maintainer Action
1. Review and merge `https://github.com/NirmanSilicon/Nirman_6.0/pull/115` into `NirmanSilicon/Nirman_6.0:algoryxz`.
2. Tag the resulting merge commit as `v6.0.0-hackathon.1` and publish the GitHub Pre-release titled `NIRMAN 6.0 — Hackathon Release`.
