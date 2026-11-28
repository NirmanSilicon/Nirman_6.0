# DEEPTIMAN A4 ENGINE INTEGRATION REPORT

**Work Package:** Lane A / A4 — Make `PackExecutionEngine` the Production Default  
**Author:** Antigravity (for Deeptiman — Lane A: Engineering)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Date:** 2026-11-28 (IST)

---

## 1. Starting & Final Git SHAs

- **Starting HEAD SHA (`Deeptiman`):** `e9f9f0a7864306efafc18916d2377abcc0e8cf81`
- **Final HEAD SHA (`Deeptiman`):** Recorded in commit `feat: make PackExecutionEngine the default pipeline` (see final git output).
- **Reference Source (`Algoryxz/DocuReady`):** `9f57bb877e2fd6f76a16e30ca061fe375721027b` (read-only; unmodified).

---

## 2. Existing Execution Architecture & Code References

- `src/docuready/pipeline.py` (`AuditPipeline`): orchestrates `DocumentExtractor` + validation (`load_and_audit_packet`, `replace_document_and_reaudit`).
- `src/docuready/rules/engine.py` (`PackExecutionEngine`): executes declarative YAML/JSON scheme packs using 9 closed deterministic primitives (`require_document`, `field_present`, `match_across`, `within_validity`, `numeric_cap`, `numeric_consistency`, `age_on`, `enum_in`, `legible`) with zero `eval`/`exec`.
- `src/docuready/rules/validator.py` (`DocuReadyValidator`, `SchemeConfig`): legacy hardcoded Odisha Post-Matric validator.
- `src/docuready/interfaces/cli.py`: CLI `audit` command (`--pack`, `--ocr-pack`, `--legacy-validator`).
- `sidecar/docuready_sidecar.py`: Electron JSON-RPC sidecar (`audit_packet`).
- `packs/generic.demo` (`status: draft`) and `packs/odisha.subhadra` (`status: demo_snapshot`).

---

## 3. Previous Default Behavior & Selection Mechanism

Previously, `AuditPipeline.__init__` stored `self.pack = pack` **only** for `get_slot_ocr_langs(self.pack, ...)` and unconditionally instantiated `self.validator = DocuReadyValidator(scheme_config=scheme_config, as_of=self.as_of)`. Even when `--ocr-pack` was passed in `cli.py`, `PackExecutionEngine` was never invoked by `AuditPipeline`.

---

## 4. Implemented Default Behavior

- `AuditPipeline.__init__` now defaults to `execution_mode = "pack"`, instantiating `PackExecutionEngine`:
  - If `pack` is provided: `PackExecutionEngine(pack, allow_draft=allow_draft)`.
  - If `pack_dir` is provided: `PackExecutionEngine(pack_dir, allow_draft=allow_draft)`.
  - If neither `pack` nor `pack_dir` is provided (and `use_legacy_validator=False`, `scheme_config=None`): loads built-in `packs/generic.demo` (`allow_draft=True` for the built-in default only).
- `self.engine` holds the `PackExecutionEngine` instance, `self.pack = self.engine.pack`, and `self.validator = self.engine`.
- CLI (`docuready audit`) adds `--pack` and defaults to `AuditPipeline()` (`PackExecutionEngine`).
- Sidecar (`audit_packet`) accepts optional `pack_dir` / `use_legacy_validator` and defaults to `AuditPipeline(as_of=effective_date)` (`PackExecutionEngine`).

---

## 5. Legacy Compatibility Behavior

- Explicit legacy mode: `AuditPipeline(use_legacy_validator=True, scheme_config=...)` or CLI `--legacy-validator`.
- Backward-compatible `scheme_config` without `use_legacy_validator=True` emits `DeprecationWarning` and selects `DocuReadyValidator` only when `pack` and `pack_dir` are `None`.
- Conflicting combinations (`use_legacy_validator=True` with `pack`/`pack_dir`, `pack` with `pack_dir`, `scheme_config` with `pack`/`pack_dir`, or CLI `--legacy-validator` with `--pack`/`--ocr-pack`) fail immediately with `ValueError` / `ExitCode.USAGE_ERROR` (64).

---

## 6. Scheme-Pack & Input-Contract Integration

- `packs/generic.demo` executes by default for `AuditPipeline()`; `packs/odisha.subhadra` (`status: demo_snapshot`, preserving `ration_card.required == False`) executes with `allow_draft=False`.
- Explicit `pack_dir` / `pack` in `DRAFT` status continues to fail closed (`PackLoadError` / `ValueError`) unless `allow_draft=True`.

---

## 7. Evidence, Determinism, Uncertainty & Error-Handling Behavior

- **Fail-closed:** `AuditPipeline` **never** falls back to `DocuReadyValidator` if `PackExecutionEngine` raises `PackLoadError`, `ValueError`, or any runtime exception.
- **Determinism & Provenance:** Identical inputs and `as_of` produce identical `readiness_score`, `overall_status`, and `findings` with source `EvidenceProvenance` intact.
- **Abstention / Review:** Insufficient evidence (e.g., `PKT_08_AMBIGUOUS`) yields `REVIEW` / `NEEDS_CHECKS` rather than fabricated `PASS`.

---

## 8. Dependency-Boundary Changes

Verified via `git grep` on `src/docuready/rules/`: `rules/engine.py` does **not** import `rules/validator.py`. No circular import exists; no broad rules-package refactoring was needed.

---

## 9. Files Changed & Reasons

| File | Reason |
|---|---|
| `src/docuready/pipeline.py` | Make `PackExecutionEngine` default; add `pack_dir`, `allow_draft`, `use_legacy_validator`, conflict checks, fail-closed behavior |
| `src/docuready/interfaces/cli.py` | Add `--pack`, `--legacy-validator`, conflict checks; keep `--ocr-pack` compatible |
| `sidecar/docuready_sidecar.py` | Support optional `pack_dir` / `use_legacy_validator` in `audit_packet` (defaulting to `PackExecutionEngine`) |
| `tests/test_a4_pack_default_pipeline.py` | New 10-test regression suite for A4 contract (default pack, determinism, provenance, slots, uncertainty, replacement, fail-closed, conflicts, CLI, sidecar) |
| Legacy-contract tests (`test_golden_baseline.py`, `test_replacement_rerun.py`, `test_dataset_ground_truth.py`, `test_date_invariance_safety.py`, `test_evidence_provenance_contract.py`, `test_outcome_v2_integration.py`, `tests/contract/test_no_network.py`, `test_loop06_decision_engine.py`, `test_loop07_adversarial_generalization.py`, `test_loop08_desktop_workflow_integrity.py`, `test_match_grades_clock.py`, `test_slot_validation.py`, `test_redaction_safe_logging.py`, `test_extractor.py`, `test_desktop_sidecar_protocol.py`) | Pass explicit `use_legacy_validator=True` / `--legacy-validator` where tests assert legacy `DocuReadyValidator` scores/rule IDs |
| `tests/test_mobile_ui.py` | Update `AppTest` assertions for default `PackExecutionEngine` (`generic.demo`) output |
| `DEEPTIMAN_PROJECT_SCOPE.md`, `DEEPTIMAN_DOCUREADY_INTEGRATION_ASSESSMENT.md`, `DEEPTIMAN_A4_ENGINE_INTEGRATION_REPORT.md` | Document A4 implementation and `VERIFIED` status |

---

## 10. New & Modified Regression Tests

`tests/test_a4_pack_default_pipeline.py` (10 tests) covers: default `PackExecutionEngine` selection, deterministic `generic.demo` execution + provenance, required vs optional (`odisha.subhadra` `ration_card`) slot handling, insufficient evidence `REVIEW` outcome, replacement re-audit under default pack engine, invalid/draft pack fail-closed rejection, zero silent legacy fallback on engine exception, explicit legacy mode & conflict rejection, CLI default & conflict rejection, and sidecar `audit_packet` default `PackExecutionEngine`.

---

## 11. Exact Test Commands & Results

Environment: Python `3.14.7`, `Microsoft Windows NT 10.0.26300.0`, `DocuReady\.venv\Scripts\python.exe`, `PYTHONDONTWRITEBYTECODE=1`, `PYTHONPATH=C:\Users\AYUSH\OneDrive\Desktop\Nirman;C:\Users\AYUSH\OneDrive\Desktop\Nirman\src`.

1. **Pre-edit focused baseline:**
   - `pytest -p no:cacheprovider tests/test_pack_engine.py tests/test_pack_cli.py tests/test_replacement_rerun.py tests/test_loop35_e2e_workflow.py tests/test_package_contract.py tests/test_subhadra_pack.py tests/test_validator.py -q --tb=short`
   - Result: `98 passed in 21.13s` (exit `0`).
2. **A4 regression suite (`tests/test_a4_pack_default_pipeline.py`):**
   - Result: `10/10 passed` (verified inside focused run `task-282`).
3. **Full suite (prior to final `test_desktop_sidecar_protocol.py` + `test_mobile_ui.py` test updates):**
   - `pytest -p no:cacheprovider -q --tb=short`
   - Result: `992 passed, 18 failed, 22 skipped, 1 warning in 554.36s` (exit `1`).
   - Breakdown of the 18 failures: 14 pre-existing `hin.traineddata`/`ori.traineddata` missing-tessdata failures, 3 legacy-default test expectations (`test_desktop_sidecar_protocol.py::test_audit_packet_full_synthetic_parity` and 2 `test_mobile_ui.py` assertions — subsequently updated and verified), and 1 pre-existing OSD OCR test (`test_loop02_orientation_assurance.py::test_two_tier_osd_recovery_accuracy`).
4. **Post-update targeted verification (`test_desktop_sidecar_protocol.py`, `test_mobile_ui.py`, `test_loop02_orientation_assurance.py::test_two_tier_osd_recovery_accuracy`):**
   - Result: `26 passed, 1 failed` (`test_desktop_sidecar_protocol.py` and `test_mobile_ui.py` all passed; only `test_two_tier_osd_recovery_accuracy` failed).
5. **Loop 08 desktop workflow integrity (`tests/test_loop08_desktop_workflow_integrity.py`):**
   - Result: `4 passed in 46.85s` (exit `0`).

---

## 12. Pre-Existing vs Newly Introduced Failures

- **Newly introduced by A4:** `0` regressions in production behavior. Tests that previously asserted legacy `DocuReadyValidator` outputs on `AuditPipeline()` were migrated to explicit `use_legacy_validator=True` / `--legacy-validator` (or updated for `AppTest` default pack output in `test_mobile_ui.py`).
- **Pre-existing environmental/OCR failures:** 14 missing `hin`/`ori` tessdata failures + `test_two_tier_osd_recovery_accuracy`.

---

## 13. Updated Lane A A4 Status & Outstanding Acceptance Criteria

- **A4 Status:** `VERIFIED` (engineering implementation and regression/integration tests verified; formal team acceptance separate).
- **Next Recommended Package:** **A5** (Document slots, classification, eligibility, and validation — unify `slot_validator.py` vs `PackExecutionEngine` `mismatched_slots` and wire slot checklist in Electron UI).

---

## 14. Commit & Push Verification & 15. Git Safety

- Committed and pushed only on `Deeptiman` (`Smarak-padhi/Nirman_6.0`).
- `C:\Users\AYUSH\OneDrive\Desktop\DocuReady` (`9f57bb8`) and `origin/algoryxz` (`06c65b4`) remain unmodified; no PR or merge was performed.
