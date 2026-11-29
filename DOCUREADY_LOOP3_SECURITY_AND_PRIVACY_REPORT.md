# DocuReady × NIRMAN 6.0 — Loop 3 Security & Privacy Report

## Security & Privacy Controls Verified in Loop 3

1. **PII Redaction Across All 3 Report Perspectives (`src/docuready/report/readiness_report.py`)**
   - Extended `_VALUE_CORRECTION_KEYS` (`original_ocr_value`, `original_value`, `ocr_value`), `_STRUCTURAL_CORRECTION_KEYS` (`source`), and `_safe_text` / `_redact_field_safe` (including email masking and safe basename handling).
   - Verified via `tests/test_readiness_report.py` (`test_pii_canary_redaction_across_all_three_report_perspectives`) that PII canaries and raw filesystem paths do not leak into applicant, reviewer, or technical reports.

2. **Multi-Applicant Packet Isolation & ZIP Hardening (`src/docuready/ingest/packet_workspace.py`)**
   - `BatchPacketWorkspace` isolates each applicant's staged files in a dedicated directory under `root_dir`, rejecting symlinks, empty files, duplicate filenames, cross-applicant mixing, and unmanaged workspace-internal files (`PacketIsolationError`).
   - `import_zip_packet` delegates archive extraction to `docuready.ingest.batch_intake.safe_extract_zip` with bounded `max_files=20`, `max_total_bytes=100 MiB`, and `max_single_bytes=50 MiB`, cleaning up partial staging directories on failure.

3. **Fail-Closed Scheme Governance (`src/docuready/rules/governance.py`)**
   - Unverified, secondary-source, expired, conflicting, or human-review-required rule versions cannot be activated (`PermissionError` / `ValueError`) and cannot bind automated decisions (`is_binding_allowed` returns `False`).

4. **Desktop & Sidecar Boundary Integrity (`apps/desktop/tests/*.test.ts`)**
   - Strict CSP, IPC sender validation, path-traversal blocking in `WorkspaceManager.getDocumentContent`, zero-PII diagnostic metadata, and generic sidecar error messages without raw exception leakage remain enforced and tested (`52/52` desktop tests passing).

5. **Open Compliance / Release Gate**
   - **C-LIC-01 (`pymupdf==2.1` AGPLv3)**: Still **OPEN**. Requires legal/licensing resolution or replacement before any external/public binary distribution.
   - **Clean-Machine Windows Qualification**: Not yet executed on an isolated clean Windows VM in this sprint.
