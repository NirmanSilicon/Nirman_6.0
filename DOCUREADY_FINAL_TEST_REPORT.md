# DocuReady — Final Test Report (NIRMAN 6.0 `Smarak`)

**Date:** 29 November 2026 (IST)

## 1. Desktop Typecheck & Test Suite (`apps/desktop`)
- **Command:** `npm run lint:types` (`tsc --noEmit`)  
  **Result:** **PASSED** (0 errors)
- **Command:** `npm test` (`node --experimental-strip-types --test --test-concurrency=1 tests/**/*.test.ts`)  
  **Result:** **43 passed, 0 failed, 0 skipped** (includes `ws_d_zip_intake.test.ts` and `ws_hi_settings_and_packaging.test.ts` plus all existing 38 tests).

## 2. Workstream Focused Python Suites (Executed After Final Edit)
- **Command:** `python -m pytest tests/test_ws_a_document_intelligence.py tests/test_ws_bc_scheme_governance.py tests/test_ws_e_ocr_corrections.py tests/test_ws_f_reporting.py tests/test_ws_g_indic_localization.py tests/test_ws_j_differentiators.py -q --tb=short`  
  **Result:** **38 passed, 0 failed** (`5.16s`)

## 3. Core Regression & Contract Suites (Executed After Final `pipeline.py` Edit)
- **Command:** `python -m pytest tests/test_check_modes_b1_b7.py tests/test_backend_intelligence_b1_b7.py tests/test_desktop_sidecar_protocol.py -q --tb=short`  
  **Result:** **24 passed, 0 failed** (`3.10s`)
- **Command:** `python -m pytest tests/test_redaction_safe_logging.py tests/test_dataset_ground_truth.py -q --tb=short`  
  **Result:** **25 passed, 0 failed** (`7.35s`)
- **Command:** `python -m pytest tests/test_date_invariance_safety.py tests/test_evidence_provenance_contract.py tests/test_match_grades_clock.py tests/test_outcome_v2_integration.py -q --tb=short`  
  **Result:** **42 passed, 0 failed** (`3.19s`)
- **Command:** `python -m pytest tests/test_golden_baseline.py tests/test_loop06_decision_engine.py tests/test_loop07_adversarial_generalization.py -q --tb=short`  
  **Result:** **45 passed, 0 failed** (`37.74s`)

## 4. Legacy / Pre-Existing `algoryxz` vs PR #103/#104 Mismatches Observed
During an earlier full-repo collection/run prior to the `AuditPipeline.__init__` fix:
- 4 legacy test files from `14c6d77` (`tests/test_a5_document_slots.py`, `tests/test_a6_applicant_workflow.py`, `tests/test_extractor.py`, `tests/test_subhadra_pack.py`) failed collection due to symbols removed in `559ae4a` (`SlotState`, `get_slot_ocr_langs`, `DEMO_SNAPSHOT_DISCLAIMER_BODY`).
- Several `14c6d77` pack-engine/tesseract-discovery tests (`test_a4_pack_default_pipeline.py`, `test_pack_matrix.py`, `test_tesseract_discovery.py`, `test_loop41_inprocess_reliability.py`, `test_primitives.py`, `test_slot_validation.py`, `test_mobile_ui.py`) remain incompatible with the `559ae4a` `DocuReadyValidator` baseline. These were NOT deleted or weakened.
