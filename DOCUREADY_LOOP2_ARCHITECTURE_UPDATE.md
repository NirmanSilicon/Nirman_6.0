# DocuReady × NIRMAN 6.0 — Loop 2 Architecture Update

- **Shared Sidecar Protocol (`sidecar/docuready_sidecar.py`):**
  - Added `record_correction` method alongside `health`, `audit_packet`, `replace_document`, `clear_session`, `shutdown`.
  - Enriched `audit_packet` and `replace_document` responses with `quality_and_expiry`, `readiness_summary`, and `human_corrections`.
- **Electron IPC & Preload (`apps/desktop/src/`):**
  - Added `corrections:record` IPC handler, `SidecarManager.recordCorrection`, and `DocuReadyBridge.recordCorrection`.
  - Extended `AuditStatusResponse` with `qualityAndExpiry`, `readinessSummary`, and `humanCorrections`.
- **Module Dependency Hygiene:**
  - Removed circular import between `docuready.normalize.normalizer` and `docuready.ingest.identifier_validation` so `docuready.evidence.*` modules import cleanly in any order.
