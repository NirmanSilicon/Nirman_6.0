# DocuReady × NIRMAN 6.0 — Master Architecture

1. **Core Validation Engine (`src/docuready/`):**
   - **B1 Cross-Document Intelligence:** 6 `MatchGrade` states (`EXACT`, `COMPATIBLE`, `CONFLICT`, `AMBIGUOUS`, `MISSING`, `INCOMPARABLE`), fail-closed `resolve_outcome()`, and `compare_fields_traced()`.
   - **B2 Deterministic Normalization:** Devanagari/Odia numeral transliteration, INR/Lakhs/Crores/Thousand parsing, non-INR foreign currency rejection, ISO `YYYY-MM-DD` disambiguation, and raw-value preservation.
   - **B3 Completeness & Quality:** `ExtractedDocument.status_reason`, `mean_ocr_confidence`, `calibrated_confidence`, and explicit `uncertainty_reason`.
   - **B4 Duplicate Detection:** Ephemeral per-audit 256-bit HMAC binary & page-text tokens, 64-bit `dHash` across 0°/90°/180°/270° rotations, anchor-based `SHARED_TEMPLATE` distinction, and advisory `RULE-DUP-*` `REVIEW` findings.
   - **B5 Temporal & Arithmetic:** Injected `as_of`, future-date guards, exact calendar-anniversary leap-year checks, and rule-specific tolerances.
   - **B6 Evidence Graph:** In-memory deterministic `EvidenceGraph` (`APPLICANT`, `DOCUMENT`, `PAGE`, `EXTRACTED_FIELD`, `CLAIM`, `EVIDENCE_ITEM`, `FINDING`, `AUDIT_RUN`; `SUPPORTS`, `CONTRADICTS`, `DUPLICATES`, `DERIVED_FROM`, `CORROBORATES`, `REQUIRES_REVIEW`).
   - **B7/A7 Lifecycle:** Immutable `AuditRunRecord` with `rule_version` & `approval_state`, `DocumentReplacementEvent`, `SUPERSEDED` parent-run linkage, `compare_audit_runs()`, and session-scoped `AuditHistoryStore` cleared on `clear_session`.
2. **Three-Mode Intake (`single_document`, `grouped_documents`, `welfare_scheme`):**
   - Reuses `AuditPipeline` + B1–B7 without duplicating engine logic.
   - `SchemeConfig` respects `enforce_income_ceiling` and explicit `mandatory_documents=[]`.
   - Unsupported UI document types (e.g., `PAN_CARD`) are not silently coerced to unrelated `DocumentType` enum values.
   - Same-slot multi-uploads emit `RULE-SLOT-COLLISION-*` `REVIEW` findings rather than silently dropping evidence.
3. **Desktop & Distribution (`apps/desktop/` & `sidecar/`):**
   - Versioned NDJSON stdio sidecar (`health`, `audit_packet`, `replace_document`, `clear_session`, `shutdown`).
   - Per-user Squirrel `DocuReady-0.1.0-Setup.exe` + Portable ZIP (`C-LIC-01` PyMuPDF AGPLv3 gate remains **OPEN**).
