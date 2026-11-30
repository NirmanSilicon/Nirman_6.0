# DocuReady × NIRMAN 6.0 — Source-to-Destination Migration Manifest

**Destination:** `Smarak-padhi/Nirman_6.0`, branch `Smarak`  
**Sources Reconciled:**
- Canonical `Algoryxz/DocuReady` `main` (`8a4caac54e258c2bbf7170759da154cbcad4e174`)
- PR #103 `feat/backend-intel-and-a7-lifecycle` (`87e88562ebd0be6025467910debbaba80f0c8a01`, packaged `0a69d75a2a6e10e9cd087e032f9d2f6d677bb2e1`)
- PR #104 `feat/document-check-modes-and-scheme-catalogue` (`f96259104663b2e1a124125f65e137e693ea3407`)
- NIRMAN `algoryxz` (`abc95e3bcd089ab37adfbc52ddd0611e54efff47`, read-only reference)

| Path / Group | Source | Category | Notes |
|---|---|---|---|
| `.github/PULL_REQUEST_TEMPLATE.md`, `docs/submission-timeline.md`, `teams/README.md`, `CONTRIBUTING.md` | NIRMAN `Smarak` (`dc26fa7`) | `KEEP_NIRMAN` | Starter NIRMAN governance structure preserved intact. |
| `DEEPTIMAN_*.md`, `SUSMITA_*.md`, `LOOP_6_*.md`, `LOOP_32_*.md`, `PRD.md`, `TRD.md`, `site/`, `packs/`, `eval/`, `synthetic_data/`, `src/docuready/workflow.py` | NIRMAN `algoryxz` (`abc95e3`) | `KEEP_CONTRIBUTOR_CHANGE` | Preserved all existing Lane A/B/Susmita team contributions and frozen evaluation manifests. |
| `src/docuready/{domain,ingest,normalize,outcome,evidence,report,rules,pipeline.py}` | PR #103 + PR #104 | `UPDATE_FROM_CANONICAL` | Brought B1–B7, Indic normalizer, ephemeral B4 duplicate detector, B6 evidence graph, B7 `AuditHistoryStore`, and 3-mode pipeline + Section 6 fixes. |
| `sidecar/docuready_sidecar.py`, `apps/desktop/src/**`, `apps/desktop/forge.config.ts` | PR #103 + PR #104 | `UPDATE_FROM_CANONICAL` | Wired `replace_document`, `clear_session`, 3-mode intake, governed catalogues, raster bbox fix, and per-user Squirrel config. |
| `docs/{security,product,governance}/`, `SECURITY.md`, `DEPENDENCY_INVENTORY.md`, `CROSS_LANE_INTERFACE_CONTRACTS.md` | PR #103 + PR #104 | `IMPORT_FROM_CANONICAL` | Added all 7 Lane B policy/governance/acceptance docs and 3-mode architecture doc. |
| `tests/test_{backend_intelligence_b1_b7,check_modes_b1_b7,indic_applicant_extraction,normalizer}.py`, `apps/desktop/tests/checkModesAndCatalogue.test.ts` | PR #103 + PR #104 | `IMPORT_FROM_CANONICAL` | Migrated and extended with Section 6 regression tests. |
| `node_modules/`, `.pytest_cache/`, `dist/`, `build/`, `apps/desktop/out/` | Local build artifacts | `EXCLUDE_GENERATED_OR_SENSITIVE` | Excluded from git; PR #103 artifact hashes preserved in `DOCUREADY_6AM_SPRINT_CLOSEOUT.md`. |
| `origin/feat/susmita-desktop-redesign` (PR #6) | NIRMAN PR #6 (DRAFT) | `DEFER_FOR_REVIEW` | Not merged; deletes `tessdata_extra` and older files; documented for manual review. |
