# NIRMAN 6.0 — Loop 6 Legacy Compatibility Report

**Branch:** `Smarak`

## Legacy Callers Updated to Explicit `use_legacy_validator=True` / `schemeId`
- Restored explicit `use_legacy_validator=True` in the 15 legacy Python test files from `origin/algoryxz`:
  - `tests/contract/test_no_network.py`, `tests/test_dataset_ground_truth.py`, `tests/test_date_invariance_safety.py`, `tests/test_desktop_sidecar_protocol.py`, `tests/test_evidence_provenance_contract.py`, `tests/test_golden_baseline.py`, `tests/test_loop06_decision_engine.py`, `tests/test_loop07_adversarial_generalization.py`, `tests/test_loop08_desktop_workflow_integrity.py`, `tests/test_match_grades_clock.py`, `tests/test_mobile_ui.py`, `tests/test_outcome_v2_integration.py`, `tests/test_redaction_safe_logging.py`, `tests/test_replacement_rerun.py`, `tests/test_slot_validation.py`.
- Added explicit `use_legacy_validator=True` in:
  - `tests/test_readiness_report.py::test_integration_with_real_audit_pipeline_packets`
  - `tests/test_loop09_release_integrity.py` (legacy sidecar parity fixture)
  - `tests/test_loop10_demo_reliability.py` (legacy demo parity fixture)
- Desktop parity & lifecycle tests:
  - `apps/desktop/tests/parity.test.ts`: Passes `packet.schemeId` (`odisha_post_matric`) to `executeAudit`, `use_legacy_validator=True` to baseline Python call, and `PYTHONPATH=src`.
  - `apps/desktop/tests/workflow_lifecycle.test.ts`: Passes `packet.schemeId` to `executeAudit`.
- Golden baselines (`GOLDEN_BASELINE.json`, `GOLDEN_BASELINE_HASHES.txt`) remain untouched.
