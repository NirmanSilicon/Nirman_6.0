# NIRMAN 6.0 — Loop 2 Conflict Resolution

**Working Branch:** `Smarak`  

## Summary of Deliberate Conflict Resolutions

1. **`origin/Smarak` vs. `origin/algoryxz` (`abc95e3`):**
   - `tests/golden/legacy_v0/GOLDEN_BASELINE_HASHES.txt`: Retained `origin/algoryxz` exact LF file (`SHA-256: de8198e89c27cfaab85f3d622735d7c89721ea0f6544e659e379b6755ef8ac86`).
   - `src/docuready/domain/enums.py` & `models.py` & `apps/desktop/src/shared/types.ts`: Preserved `SlotState`, `SlotStatusSummary`, `AuditResult.slot_statuses`, `pack_status`, and `DEMO_SNAPSHOT_DISCLAIMER_*` alongside Loop 1–3 models.
   - `src/docuready/pipeline.py` & `rules/engine.py`: Preserved `PackExecutionEngine` (`pack`, `pack_dir`, `allow_draft`, `slot_statuses`) while retaining `use_legacy_validator=True` default when `pack`/`pack_dir` are omitted so golden/Loop 06–10/desktop parity contracts remain intact.
   - `src/docuready/rules/primitives.py`: Preserved `eval_field_present` fail-closed `INDETERMINATE` behavior for Subhadra while retaining B5 calendar-year/month validity and future-date checks.
   - `src/docuready/report/exporter.py`: Preserved `DEMO_SNAPSHOT_DISCLAIMER_*` emission alongside applicant/technical/checklist exporters.
   - `sidecar/docuready_sidecar.py` & `sidecar/docuready_sidecar.spec`: Preserved A6 `workflow_*`, `list_schemes`, `SESSION_EXPIRED` error mapping, `export_perspective_report`, and `packs/` PyInstaller bundling.
   - `apps/desktop/src/main/sidecar.ts`, `workspace.ts`, `tests/document_nav.test.ts`, `tests/finding_panel.test.ts`: Preserved A6 `SidecarManager` methods, `stageWorkflowDocuments`, and added `node:module` `registerHooks` `.tsx` loader.

2. **`origin/feat/susmita-desktop-redesign` (`eeb57d9`):**
   - `FindingPanel.tsx`: Cleanly integrated (`3/3` tests passing).
   - `DocumentNav.tsx`: Restored 7-state `slotStatuses` rendering overwritten by `eeb57d9`'s older `7ceba7e` base (`3/3` tests passing).
   - `EvidenceViewer.tsx`, `main.tsx`, `styles.css`: Retained Loop 1–3 multi-screen `app-frame`, 3-mode intake, `ResultsExperience`, `CrossDocComparison`, and `EvidenceExplorerPanel` architecture.
