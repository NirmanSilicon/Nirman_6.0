# NIRMAN 6.0 — Loop 3 Full Test Report

**Verified Commit SHA:** `7c818f2d6fc99b61b9b5f9a8b712316ea118e91d` (`Smarak`)  
**Environment:** Windows 11 x64, Python 3.12.10, Node v24.13.0, PyInstaller 6.22.3  

## 1. Python Full Suite (`python -m pytest -q --tb=short`)

- **Collected:** `1,184` tests
- **Result:** **1,173 passed, 11 failed, 0 skipped**, 3 warnings in `320.19s` (`0:05:20`)
- **All 11 Failures (Single Root Cause — Default Mode Divergence):**
  - `tests/test_a4_pack_default_pipeline.py` (6 failed): `test_default_pipeline_selects_pack_execution_engine`, `test_default_pipeline_executes_generic_demo_deterministically_with_provenance`, `test_replacement_reaudit_uses_pack_engine_by_default`, `test_engine_exception_never_falls_back_to_legacy_validator`, `test_cli_default_uses_pack_engine_and_rejects_conflicting_flags`, `test_sidecar_audit_packet_uses_pack_engine_by_default`.
  - `tests/test_a5_document_slots.py` (5 failed): `test_generic_demo_slot_statuses_and_determinism`, `test_missing_required_slot_detected_and_never_satisfied`, `test_mismatched_vs_uncertain_and_unsupported_slots_distinguished`, `test_duplicate_slot_uploads_preserved_and_flagged`, `test_sidecar_exposes_canonical_slot_statuses`.
  - **Root Cause:** `test_a4`/`test_a5` expect `AuditPipeline()` with no `pack`/`pack_dir` to default to `execution_mode="pack"` (`generic.demo`), whereas `Smarak` retains `use_legacy_validator=True` (`Odisha Post-Matric Scholarship`) by default so that all 48+ golden, Loop 06–10, and desktop parity tests pass.
- **Pass Coverage:** Golden baselines, B1–B7, Subhadra pack, A6 workflow, Indic OCR eval, Batch Workspace, Scheme Governance, Readiness Reporting, ZIP/IPC security, `test_loop09_release_integrity.py`, and `test_loop10_demo_reliability.py` all **PASSED**.

## 2. Desktop Verification (`apps/desktop`)

- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npx vite build --config vite.renderer.config.ts`: **PASS**
- `npm test`: **PASS** — **59 passed, 0 failed, 0 skipped** (`38921.441ms`)
