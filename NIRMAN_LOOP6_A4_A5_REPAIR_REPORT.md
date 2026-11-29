# NIRMAN 6.0 — Loop 6 A4/A5 Repair Report

**Branch:** `Smarak`

## Changes Implemented
1. **`src/docuready/pipeline.py`:** Updated `use_legacy` selection from `(use_legacy_validator is None and pack is None and pack_dir is None)` to `(use_legacy_validator is True) or (scheme_config is not None)`, making `AuditPipeline()` default to `PackExecutionEngine` (`generic.demo`).
2. **`sidecar/docuready_sidecar.py`:** Added `use_legacy_validator`, `pack_dir`, and `allow_draft` support in `audit_packet`; when `scheme_id` is omitted and `use_legacy_validator` is false, defaults to `generic.demo` pack execution while preserving `replace_document` and explicit `scheme_id` resolution.
3. **`tests/test_a4_pack_default_pipeline.py`:** Added `test_explicit_scheme_config_and_sidecar_welfare_scheme_selection` covering explicit `SchemeConfig` legacy mode and explicit sidecar `scheme_id="odisha_post_matric"`.
4. **`src/docuready/ingest/extractor.py`:** Added `get_slot_ocr_langs` helper.
