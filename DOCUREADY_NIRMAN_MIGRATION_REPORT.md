# DocuReady × NIRMAN 6.0 — Migration Report

**Destination Repository:** `https://github.com/Smarak-padhi/Nirman_6.0.git`  
**Destination Branch:** `Smarak`  
**Source SHAs Reconciled:**
- NIRMAN `Smarak` starter: `dc26fa7669c5076bb6cd09ba56e08845636bb3a1`
- NIRMAN `algoryxz` team integration: `abc95e3bcd089ab37adfbc52ddd0611e54efff47`
- Canonical `Algoryxz/DocuReady` `main`: `8a4caac54e258c2bbf7170759da154cbcad4e174`
- Canonical PR #103 (`feat/backend-intel-and-a7-lifecycle`): `87e88562ebd0be6025467910debbaba80f0c8a01` (packaged `0a69d75a2a6e10e9cd087e032f9d2f6d677bb2e1`)
- Canonical PR #104 (`feat/document-check-modes-and-scheme-catalogue`): `f96259104663b2e1a124125f65e137e693ea3407`

## Contributor Work Preserved
- **Deeptiman:** A1–A6 engineering reports, CI/memory stability docs, and Lane A baseline records.
- **Akriti:** Evaluation reports, `eval/` manifests, and `evidence/` records.
- **Susmita:** `SUSMITA_S1_DOMAIN_EVIDENCE_SPEC.md`, `SUSMITA_WEBSITE_EVIDENCE_UX_HANDOFF.md`, and `site/` redesign. (Open Draft PR #6 `feat/susmita-desktop-redesign` remains unmerged and untouched on remote.)
- **Smarak:** Lane B security, privacy, fingerprinting, licensing, human-review, and scheme-governance policies.

## Section 6 Corrections Applied During Migration
1. `isSchemeVerifiedForBindingChecks()` wired into UI governance notice (`main.tsx`).
2. Advisory/unverified schemes do not trigger `RULE-DOC-01` or income-ceiling failures (`docuready_sidecar.py`, `validator.py`).
3. `single_document` and `grouped_documents` modes use `enforce_income_ceiling=False` and `income_ceiling=None`.
4. `SchemeConfig` distinguishes `mandatory_documents=[]` from `None`.
5. Unsupported UI document types (e.g. `PAN_CARD`) are not silently reclassified to `DocumentType` enum slots (`pipeline.py`).
6. Same-slot multi-uploads emit `RULE-SLOT-COLLISION-*` `REVIEW` findings (`pipeline.py`).
7. `AuditRunRecord` records `rule_version` and `approval_state` (`audit_history.py`).

## Open Gates
- `C-LIC-01` (`pymupdf==2.1` AGPLv3 clearance): **OPEN**
- CI on `Nirman_6.0:Smarak` SHA: **NOT RUN**
- Clean-machine Windows qualification on integrated SHA: **NOT RUN**
- Independent reviewer sign-off (Akriti + Susmita): **PENDING**
