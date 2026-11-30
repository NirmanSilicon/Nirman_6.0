# DOCUREADY INTELLIGENCE EXPANSION ROADMAP & TEAM OWNERSHIP PLAN

**Date:** 2026-11-29 (IST)  
**Branch:** `Deeptiman` (`Smarak-padhi/Nirman_6.0`)  
**Baseline Commit:** `137387bcf5b89fe9a9fc14606f974c399dc6baea`  
**Author:** Deeptiman — Lane A Engineering  
**Status:** **PROPOSAL FOR TEAM ALIGNMENT** (Documentation & Planning Only — No Features Implemented)

---

## 1. Product Vision

**DocuReady is an offline-first intelligent document verification and consistency engine that understands multi-document relationships, detects discrepancies, traces evidence to its source, and explains what needs attention.**

It is an **applicant-side preparation and review assistant**. It must **never** claim to be:
- A government approval or sanctioning authority.
- A legal advisor.
- An automatic fraud detector.
- An authoritative eligibility predictor.
- A guarantee of government-portal acceptance.

All conclusions remain deterministically grounded in configured scheme rules (`packs/`) and submitted evidence. Uncertain or ambiguous evidence must be surfaced as **uncertainty or human review**, never collapsed into synthetic certainty.

---

## 2. Existing Capability Inventory

Grounded in actual inspection of `src/docuready/`, `packs/`, `sidecar/`, and `apps/desktop/src/`:

| Capability Area | Observed Implementation | Current Classification | Identified Gaps |
|---|---|---|---|
| **Closed Rule Primitives & Pack Engine** | `src/docuready/rules/primitives.py` (9 primitives incl. `match_across`, `within_validity`, `numeric_cap`, `numeric_consistency`, `age_on`, `enum_in`, `legible`), `engine.py` (`PackExecutionEngine`), `pipeline.py` (`AuditPipeline` A4 default) | `IMPLEMENTED — VERIFIED` | Cross-document comparison outcomes need explicit normalized vs. raw comparison contract; no relationship graph export. |
| **Field Normalization** | `src/docuready/normalize/normalizer.py` (`normalize_indic_digits`, `validate_verhoeff`, `normalize_name`, `compare_names`, `compare_dates`, `compare_amounts`, `compare_identifiers`, `parse_and_normalize_date`, `validate_ifsc_code`, `normalize_income`) | `IMPLEMENTED — VERIFIED` | Missing address/institution/academic-year normalizers, Indian numbering word/grouping edge cases, and policy-gated contextual aliases (e.g. `Odisha`/`Orissa`). |
| **Document Slot Classification & Completeness** | `src/docuready/ingest/slot_classifier.py`, `rules/slot_validator.py`, `domain/models.py` (`SlotState`, `SlotStatusSummary`), `packs/generic.demo`, `packs/odisha.subhadra` | `IMPLEMENTED — NOT VERIFIED` (A5 pending desktop Node/UI build check) | Page-count/sequence completeness and expected-field completeness per scheme slot need extension (`DI-03`). |
| **Ingestion & OCR Quality Signals** | `src/docuready/ingest/` (`extractor.py`, `deskew.py`, `adaptive_ocr.py`, `region_ocr.py`, `spatial_layout.py`, `table_association.py`, `tesseract_discovery.py`) | `PARTIALLY IMPLEMENTED` | Handles deskew, orientation, adaptive OCR, and region OCR; lacks unified applicant-facing quality diagnostics for blur, low DPI, cropped text, blank pages, and contrast (`DI-05`). |
| **Confidence Calibration & Evidence Provenance** | `src/docuready/evidence/calibrator.py`, `features.py`, `states.py`, `domain/models.py` (`EvidenceProvenance`), `apps/desktop/src/shared/evidence.ts`, `coordinates.ts` | `IMPLEMENTED — VERIFIED` (backend) / `PARTIALLY IMPLEMENTED` (explainability contract) | Findings carry provenance and `reason_code`, but lack a unified structured explanation object exposing original vs. normalized values, rule version, and explicit comparison outcome (`DI-06`). |
| **Duplicate Detection** | A5 slot duplicate tracking (`AuditPipeline` / `SlotState.DUPLICATE`) | `PARTIALLY IMPLEMENTED` | Detects same-slot duplicate uploads; lacks 3-tier SHA-256 exact, page-content fingerprint, and perceptual near-duplicate candidate detection (`DI-04`). |
| **Applicant Workflow & Sidecar IPC** | `src/docuready/workflow.py` (`ApplicantWorkflowManager`), `sidecar/docuready_sidecar.py`, `apps/desktop/src/main/` (`ipc.ts`, `security.ts`, `workspace.ts`, `sidecar.ts`) | `IMPLEMENTED — NOT VERIFIED` (A6 pending Tier 2 release qualification) | Single-applicant workflow wired; batch multi-session orchestration deferred (`DI-10`). |
| **Replacement, Re-Audit & Redacted Reporting** | `src/docuready/pipeline.py` (`replace_document_and_reaudit`), `report/redact.py`, `report/exporter.py` | `PARTIALLY IMPLEMENTED` (A7 in progress) | Missing replacement lineage (`replaces`, `SUPERSEDED`), diffed re-audit history, and UI/IPC replacement wiring (`DI-09`). |
| **Document Relationship Graph** | None (`findings` + `evidence` are flat lists) | `NEW CAPABILITY` | Needs evidence-derived graph model and desktop viewer linkage (`DI-07`). |
| **Suspicious Alteration Indicators** | None | `REQUIRES TEAM ACCEPTANCE` (Research / Gated) | Must not be implemented without false-positive, privacy, security, and Akriti evaluation gates (`DI-11`). |

---

## 3. Intelligence Expansion Initiatives (`DI-01` through `DI-11`)

All initiatives **supplement** (never replace) existing Lane A work packages **A1–A8**:
- **A4:** Scheme execution and deterministic validation (`PackExecutionEngine`).
- **A5:** Document slots and scheme-driven completeness.
- **A6:** Applicant workflow and backend session.
- **A7:** Replacement, revalidation, re-audit, and audit history.
- **A8:** Architecture and interface contracts.

| ID | Initiative | Classification | Priority | A1–A8 Dependency | Core Scope & Acceptance Criteria |
|---|---|---|---|---|---|
| **DI-01** | **Cross-Document Intelligence** | `NEEDS EXTENSION` | **P0** | A4, A8 | Compare applicant name, DOB, address, institution, academic year, income, IDs, and scheme-configured fields across documents. Emit explicit outcomes: `EXACT_MATCH`, `NORMALIZATION_EQUIVALENT`, `POSSIBLE_MATCH_REQUIRES_REVIEW`, `CONTRADICTION`, `MISSING_INFORMATION`, `INSUFFICIENT_EVIDENCE`. Preserve raw + normalized values and provenance; never treat fuzzy similarity alone as identity. |
| **DI-02** | **Field Normalization** | `NEEDS EXTENSION` | **P0** | A4, A8 | Extend `normalizer.py` safely for case, whitespace, punctuation, date formats (`15/04/2005` vs `15 April 2005`), Indian numbering (`78,500` vs `78500.00`), Unicode/Indic digits, and policy-approved contextual aliases (e.g. `Odisha`/`Orissa` only under explicit pack policy). Always retain original source text. |
| **DI-03** | **Document Completeness Intelligence** | `NEEDS EXTENSION` | **P1** | A5, A4 | Extend A5 slots for required/optional absence, wrong document category, missing expected fields, unreadable/corrupted files, and scheme-defined page or validity/expiry checks. Never invent statutory or page requirements without an accepted source. |
| **DI-04** | **Duplicate Document Detection** | `NEEDS EXTENSION` | **P1** | A5, A6 | Separate 3 levels: (1) **Exact** (SHA-256 file hash), (2) **Page** (deterministic page-content fingerprint), (3) **Near** (perceptual similarity candidate for manual review, never proof of fraud). Never silently delete or merge applicant uploads. |
| **DI-05** | **Document Quality Intelligence** | `PARTIALLY IMPLEMENTED` | **P1** | A1, A2, A5 | Extend `ingest/` signals for blur, low DPI, cropped text, blank pages, rotation, skew, contrast, unreadable regions, and verifiable page sequence gaps. Provide actionable applicant explanations; validate against representative scans before decision use. |
| **DI-06** | **Explainable Evidence Engine** | `NEEDS EXTENSION` | **P0** | A4, A8 | Standardize finding explanation contract: rule & rule version, check performed, source doc refs, extracted values, original + normalized values, page/bbox provenance, comparison outcome, confidence/uncertainty state, explanation, remediation, and human-review flag. Never fabricate coordinates or page numbers. |
| **DI-07** | **Document Relationship Graph** | `NEW CAPABILITY` | **P2** | A4, A8, DI-01, DI-06 | Derive structured graph (`Applicant`, `Application`, `Document`, `ExtractedField`, `ValidationRule`, `Finding`, `EvidenceReference`) with states `CONSISTENT`, `NEEDS_REVIEW`, `DIFFERENCE_FOUND`, `INSUFFICIENT_INFORMATION`. Edges must reference real evidence IDs and link desktop UI back to source page/region. |
| **DI-08** | **Temporal & Arithmetic Consistency** | `NEEDS EXTENSION` | **P2** | A4, DI-01, DI-02 | Audit and extend deterministic checks for date relationships, academic-year consistency, certificate validity periods, age, income comparisons, marks/percentages, totals, and impossible date orderings. Must remain scheme-configured and deterministic. |
| **DI-09** | **Audit History & Change Intelligence** | `PARTIALLY IMPLEMENTED` | **P3** | A7, A6 | Operationalize A7: document version history, replacement lineage, changed-field summaries, affected rules, superseded findings, resolved/unresolved diffs, report regeneration, and retention boundaries. |
| **DI-10** | **Batch Processing** | `DEFERRED` | **P3** | A6, A7, DI-09 | Future operator workflow for multiple independent applicant sessions with strict session isolation, per-application status, resource budgets, queue/retry, cancellation, and failure isolation. Deferred until single-applicant journey is stable. |
| **DI-11** | **Suspicious Alteration Indicators** | `REQUIRES TEAM ACCEPTANCE` | **Research / Gated** | A8, Smarak, Akriti | Research-only anomaly signals (font/rendering inconsistency, visual patches, metadata anomalies, page dimension variance, edit boundaries, duplicate manipulation). Never produce fraud/authenticity verdicts; require evidence, false-positive analysis, human-review policy, privacy/security approval, and independent evaluation before production use. |

---

## 4. Prioritization & Dependency Sequence

- **P0 — Trustworthy Intelligence Foundation (`DI-01`, `DI-02`, `DI-06`):** Core differentiators. `DI-02` normalization feeds `DI-01` comparison outcomes, and `DI-06` exposes both transparently without fabricating provenance.
- **P1 — Input Quality & Completeness (`DI-03`, `DI-05`, `DI-04`):** Prevents garbage-in/garbage-out by improving slot completeness, scan quality diagnostics, and 3-level duplicate detection on top of A5/A6.
- **P2 — Advanced Relationship Understanding (`DI-07`, `DI-08`):** Builds the evidence-backed relationship graph (`DI-07`) and richer scheme-configured temporal/arithmetic rules (`DI-08`) once P0 contracts are stable.
- **P3 — Lifecycle & Scale (`DI-09`, `DI-10`):** Completes A7 audit history/diffing (`DI-09`) and defers multi-session batch processing (`DI-10`) until single-applicant execution is verified end-to-end.
- **Research / Gated (`DI-11`):** Strictly gated behind privacy, security, false-positive, and evaluation acceptance.

### Dependency & Milestone Sequence

```text
[A6 CI/Release Closure + A1-A3 Reliability]
                 │
                 ▼
     [Finalize A5 / A7 / A8 Contracts]
                 │
                 ▼
   [P0: DI-02 Normalization ─► DI-01 Cross-Doc ─► DI-06 Explainability]
                 │
                 ├──► [P1: DI-03 Completeness + DI-05 Quality + DI-04 Duplicates]
                 │
                 ▼
   [P2: DI-07 Relationship Graph + DI-08 Temporal/Arithmetic]
                 │
                 ▼
   [P3: DI-09 Audit History (A7)] ──► [DI-10 Batch Processing (Deferred)]
                 │
                 ▼
   [Research/Gated: DI-11 Alteration Indicators (Smarak + Akriti Gate)]
```

1. **Milestone M0 (Current / 3 AM Progress Milestone):** Roadmap alignment and team ownership visibility only (not feature implementation).
2. **Milestone M1 (Foundation Closure):** Close A6 Tier 2 Windows qualification, A1–A3 reliability, and A5/A7/A8 interface contracts.
3. **Milestone M2 (P0 Intelligence):** Implement and evaluate `DI-02`, `DI-01`, and `DI-06`.
4. **Milestone M3 (P1 Input Intelligence):** Implement `DI-03`, `DI-05`, and `DI-04`.
5. **Milestone M4 (P2 & P3):** Implement `DI-07`, `DI-08`, and `DI-09`; evaluate `DI-10` readiness; keep `DI-11` research-gated.

---

## 5. Shared Technical Acceptance, Evidence & Privacy Criteria

Every future initiative must satisfy all 8 cross-cutting gates:
1. **Determinism:** Reproducible outputs for identical inputs, engine versions, `as_of` clock, and scheme pack configuration.
2. **Explainability:** Findings retain rule version, reason, raw + normalized values, and real source evidence.
3. **Uncertainty:** Ambiguous evidence maps to `REVIEW` / `POSSIBLE_MATCH_REQUIRES_REVIEW`, never invented certainty.
4. **Privacy:** Local-first processing, PII-redacted logs (`report/redact.py`), zero accidental PII persistence in renderer storage, and explicit retention boundaries.
5. **Scheme Governance:** Rules live in versioned `packs/`; statutory claims require traceable sources; demo packs remain explicitly labelled.
6. **Security:** Electron IPC, `WorkspaceManager` containment, and sidecar protocol boundaries remain authoritative.
7. **Evaluation:** Accuracy or matching changes require independent evaluation by Akriti; no weakened assertions.
8. **Licensing:** Any new dependency requires Smarak's licensing review prior to adoption.

---

## 6. Proposed Team Ownership & RACI Plan (For Discussion)

| Contributor | Role | Proposed Scope | Status |
|---|---|---|---|
| **Deeptiman** | Lane A Engineering | Python backend & deterministic intelligence (`DI-01`–`DI-09`), normalization/comparison contracts, `PackExecutionEngine`, ingestion quality signals, duplicate fingerprints, relationship graph model + desktop integration, engineering tests & architecture docs. | **Active (Lane A)** |
| **Smarak** | Security & Integration | Security & privacy architecture review, sensitive-data lifecycle & hash/fingerprint privacy review, IPC/sidecar attack-surface review, dependency licensing, scheme-source governance, human-review/false-positive policy, feature acceptance, `algoryxz` integration & submission. | **`PROPOSED — AWAITING AGREEMENT`** *(Additional coding not assumed)* |
| **Akriti** | Independent Evaluation | Authoritative ownership of evaluation datasets (`eval/`), independent scoring, accuracy benchmarks, and acceptance of matching/normalization performance (`DI-01`, `DI-02`, `DI-05`, `DI-11`). | **Authoritative (Protected)** |

**Coordination Checkpoints:**
- **Deeptiman ↔ Akriti:** Freeze `DI-01`/`DI-02`/`DI-06` output schemas in A8 interface contracts before benchmark scoring; Akriti independently scores normalization/comparison changes.
- **Deeptiman ↔ Smarak:** Review privacy/hash storage (`DI-04`), scheme-pack source citations (`DI-03`, `DI-08`), dependency licenses, and `DI-11` human-review/false-positive policy prior to implementation.

---

## 7. Risks, Open Decisions & Explicit Non-Goals

### Key Risks & Open Decisions
- **Licensing Gate:** PyMuPDF / AGPLv3 and any future OCR/perceptual-hash libraries require Smarak's sign-off before distribution.
- **Scheme Source Authority:** `DI-03` and `DI-08` statutory rules require verified policy citations; demo packs must not be mistaken for official portal rules.
- **False-Positive Risk:** Fuzzy matching (`DI-01`), near-duplicates (`DI-04`), and alteration signals (`DI-11`) must route to human review rather than automated rejection.

### Explicit Non-Goals
- No automated government eligibility approval or portal-acceptance guarantee.
- No automated fraud or document-forgery verdicts.
- No cloud/external API transmission of applicant documents or PII.
- No implementation of `DI-01`–`DI-11` or dependency additions in this roadmap task.
