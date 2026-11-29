# NIRMAN 6.0 — Loop 3 Backend & Sidecar Verification

**Verified Commit SHA:** `7c818f2d6fc99b61b9b5f9a8b712316ea118e91d` (`Smarak`)

## Verified Capabilities
- **Sidecar Startup, NDJSON Protocol & Error Handling:** Verified in `sidecar.test.ts`, `test_desktop_sidecar_protocol.py`, and `packaged_sidecar.test.ts` (including `SESSION_EXPIRED` mapping and structured error codes without raw exception leakage).
- **A6 6-Step Applicant Workflow & `list_schemes`:** Verified end-to-end in `tests/test_a6_applicant_workflow.py` and `apps/desktop/tests/a6_workflow_e2e.test.ts` against the PyInstaller binary with `packs/` bundled.
- **Intake, 3-Mode Checking & Audit History:** Verified in `test_check_modes_b1_b7.py`, `test_human_corrections.py`, and `workflow_lifecycle.test.ts`.
- **Batch Isolation, Scheme Governance, Reporting & Indic Eval:** Verified in `test_packet_workspace.py`, `test_scheme_governance.py`, `test_readiness_report.py`, and `test_indic_eval.py`.
- **Packaged OCR & Release Integrity:** `test_loop09_release_integrity.py` and `test_loop10_demo_reliability.py` passed in full `pytest` (`7c818f2`).
