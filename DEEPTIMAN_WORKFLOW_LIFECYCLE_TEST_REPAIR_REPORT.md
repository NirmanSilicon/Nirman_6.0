# DEEPTIMAN WORKFLOW LIFECYCLE TEST REPAIR REPORT

**Date:** 2026-11-29 (IST)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Starting SHA:** `039e9e1f6536755fe74e1c8a2517ab9bfed9867e`  
**CI Run Addressed:** `Deeptiman Fast Engineering CI` run `46178805661` (`2m 24s`; Python Tier 1 PASS, `npm ci` PASS, `lint:types` PASS, `test:fast` 27 passed / 2 failed)

---

## 1. Failure A — Legacy Scheme Expectation (`workflow_lifecycle.test.ts:66`)

- **Cause:** `Desktop Workflow Lifecycle: Registration, Packet Creation, Sidecar Execution, and Isolation` created a packet with legacy scheme ID `"odisha_post_matric"` and invoked `sidecarManager.executeAudit(...)` without passing `schemeId`. The sidecar defaulted to `generic.demo`, which deterministically evaluates `synthetic_data/pkt_01_clean` (`as_of = 2026-11-16`) to `NEEDS_CHECKS` (`readiness_score: 70`, `14` findings: `11 PASS`, `3 REVIEW`, `0 FAIL`), whereas the stale test asserted `NO_ISSUES_FOUND` and `100`.
- **Correction (`apps/desktop/tests/workflow_lifecycle.test.ts`):**
  - Updated packet creation to use real supported pack ID `"generic.demo"` and forwarded `stagedPacket.schemeId` explicitly to `sidecarManager.executeAudit(...)`.
  - Updated assertions to match the independently reproduced deterministic `generic.demo` output (`scheme_name === "generic.demo"`, `overall_status === "NEEDS_CHECKS"`, `readiness_score === 70`, `14` findings, `PASS: 11`, `REVIEW: 3`, `FAIL: 0`, extracted evidence present).
  - Added fail-closed verification confirming that passing unsupported `"odisha_post_matric"` to `executeAudit(...)` returns `status === "failed"` with an error message and no silent fallback.

---

## 2. Failure B — Fabricated Evidence Expectation (`workflow_lifecycle.test.ts:269`)

- **Cause:** `Human Review UX: REVIEW/MANUAL_REVIEW & MISSING Taxonomy Normalization and Filtering` expected `normalized.evidenceItems.length === 3` for 3 findings where `RULE-DOC-01` (`MISSING`) had `evidence: []`. Commit `ab37b2b` aligned `apps/desktop/src/shared/evidence.ts` (`normalizeFindingsAndEvidence`) so findings with empty `evidence: []` no longer fabricate synthetic `NormalizedEvidenceItem` entries (`normalized.evidenceItems.length === 2`).
- **Correction (`apps/desktop/tests/workflow_lifecycle.test.ts`):**
  - Preserved `normalized.findings.length === 3` and updated `normalized.evidenceItems.length === 2`.
  - Verified `RULE-DOC-01` remains in `normalized.findings` with `status === "MISSING"`, `documents_involved: ["income_certificate.pdf"]`, `remediation`, and `evidence: []`, while confirming no synthetic `NormalizedEvidenceItem` is generated for `RULE-DOC-01`.
  - Verified `RULE-NAME-02` (`REVIEW`) and `RULE-CASTE-01` (`PASS`) preserve `hasProvenance === true`, bounding boxes, `matchGrade`, and valid page-based indexing (`evidenceByDocumentAndPage["aadhaar.pdf"][1]`, `evidenceByDocumentAndPage["caste.pdf"][1]`), and preserved `REVIEW`/`FAIL`/`PASS` filtering.

---

## 3. Local Verification

- **`apps/desktop/tests/workflow_lifecycle.test.ts` + 8 other non-`node_modules` fast desktop test files (9 files, 26 tests):** **`26 passed, 0 failed in 125877.42 ms`** (exit `0`). (`finding_panel.test.ts` omitted locally only because `apps/desktop/node_modules` is not installed locally; verified in Fast CI.)

---

## 4. Workstream Statuses & Protected Ownership

- **A4:** `VERIFIED` | **A5:** `IMPLEMENTED — NOT VERIFIED` | **A6:** `IMPLEMENTED — NOT VERIFIED` (pending Fast CI pass & manual Tier 2 Windows Release Qualification).
- **Protected Paths/Branches:** `src/docuready/normalize/field_utils.py` (SHA-256 `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855`), `week2/validation-engine-migration`, `origin/algoryxz`, `C:\Users\AYUSH\OneDrive\Desktop\DocuReady`, `eval/`, `synthetic_data/`, `LICENSING_DECISION.md`, and `PRIVACY_NETWORK_AUDIT.md` remain untouched.
