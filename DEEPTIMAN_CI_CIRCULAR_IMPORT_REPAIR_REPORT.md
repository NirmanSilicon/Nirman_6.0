# DEEPTIMAN CI CIRCULAR IMPORT REPAIR REPORT

**Date:** 2026-11-28 (IST)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Starting SHA:** `e6c1f7a92a58fec1ceb847a070e87965f5b4f10e`  
**Failed CI Run Addressed:** `Windows desktop release qualification` run `46173584422`

---

## 1. Exact Import-Cycle Root Cause

In `Windows desktop release qualification` run `46173584422`, `tests/test_package_contract.py::test_cli_invocation_via_module` (`python -m docuready.interfaces.cli --help`) failed with:
```text
ImportError: cannot import name 'normalize_name' from partially initialized module 'docuready.normalize.normalizer' (most likely due to a circular import)
```
**Import chain:**
`docuready.interfaces.cli` → `docuready.outcome.resolver` → `docuready.outcome.__init__` → `docuready.outcome.safety_layer` → `docuready.normalize.normalizer` → `docuready.ingest.identifier_validation` → `docuready.ingest.__init__` (eagerly imported `docuready.ingest.extractor`) → `docuready.ingest.extractor` → `from docuready.normalize.normalizer import normalize_name` (partially initialized!).

---

## 2. Minimal Lazy-Export Fix (`src/docuready/ingest/__init__.py`)

Updated `src/docuready/ingest/__init__.py` to use PEP 562 module-level `__getattr__`, `__dir__`, and `TYPE_CHECKING` for `DocumentExtractor` and `detect_document_type`, preserving `__all__ = ["DocumentExtractor", "detect_document_type"]`.
- Importing `docuready.ingest` or `docuready.ingest.identifier_validation` no longer triggers `docuready.ingest.extractor` initialization.
- Accessing `docuready.ingest.DocumentExtractor` or `docuready.ingest.detect_document_type` lazily loads `docuready.ingest.extractor` and returns the exact public objects.
- `src/docuready/__init__.py` lazy `AuditPipeline` export remains intact (preserving Loop 08 fast sidecar startup).

---

## 3. Regression Tests Added (`tests/test_package_contract.py`)

Added 5 fresh-process subprocess tests alongside existing `test_cli_invocation_via_module` and package contract checks:
1. `test_ingest_package_import_is_lazy`
2. `test_identifier_validation_import_does_not_load_extractor`
3. `test_normalizer_import_in_fresh_process`
4. `test_ingest_public_api_lazy_exports`
5. `test_reverse_import_order_extractor_then_normalizer`

---

## 4. Local Test Results (Python 3.14.7, Windows)

- **Focused Suite (`test_package_contract.py`, `test_normalizer.py`, `test_extractor.py`, `test_a6_applicant_workflow.py`, `test_a5_document_slots.py`, `test_a4_pack_default_pipeline.py`, `test_loop08_desktop_workflow_integrity.py`):** **`61 passed in 46.25s`** (exit `0`).
- **Full Python Suite (`pytest -p no:cacheprovider -q --tb=short`):** **`1012 passed, 14 failed, 22 skipped, 1 warning in 171.85s`** (exit `1`).
  - `test_cli_invocation_via_module` **PASSED**; all 5 new import-order tests **PASSED**; all 4 Loop 08 tests **PASSED**; `test_loop02_orientation_assurance.py::test_two_tier_osd_recovery_accuracy` **PASSED**.
  - All `14` failures are the pre-existing missing `hin.traineddata`/`ori.traineddata` tessdata failures in `C:\Program Files\Tesseract-OCR\tessdata\`.

---

## 5. Workstream Statuses & Protected Checks

- **A4:** `VERIFIED` | **A5:** `IMPLEMENTED — NOT VERIFIED` | **A6:** `IMPLEMENTED — NOT VERIFIED` (pending Windows CI `windows-release-qualification.yml` completion on the new commit).
- **Untracked File Preservation:** `src/docuready/normalize/field_utils.py` (SHA-256 `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855`) and branch `week2/validation-engine-migration` remain untouched.
- **Protected Paths:** `eval/`, `synthetic_data/`, `LICENSING_DECISION.md`, `PRIVACY_NETWORK_AUDIT.md`, `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`, and `origin/algoryxz` remain untouched.
