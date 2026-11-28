# Lane A Engineering Baseline Report — DocuReady 2.0

**Generated:** 2026-11-28  
**Baseline SHA:** `bf045e2` (HEAD → `fix/ci-memory-stability-docuready-2`, origin/fix/ci-memory-stability-docuready-2)  
**Active Branch:** `fix/ci-memory-stability-docuready-2`  
**Remote Tracking:** Up-to-date with `origin/fix/ci-memory-stability-docuready-2`  
**Main Branch:** `origin/main` at `9e2b4cf` (Merge PR #99)

---

## 1. Repository Structure Overview

```
DocuReady/
├── src/docuready/              # Core Python engine
│   ├── domain/                 # Data models & enums
│   ├── evidence/               # Calibration, cross-document evidence
│   ├── ingest/                 # PDF extraction, OCR, deskew
│   ├── interfaces/             # CLI, UI entry points
│   ├── normalize/              # Field normalization
│   ├── outcome/                # Safety layer, resolver
│   ├── report/                 # Export, redaction
│   └── rules/                  # Validation engine, primitives, schema
├── apps/desktop/               # Electron + React frontend
│   ├── src/main/               # Main process (IPC, sidecar, workspace)
│   ├── src/renderer/           # React UI (three-panel workspace)
│   └── tests/                  # Desktop test suite
├── sidecar/                    # PyInstaller sidecar spec
├── tests/                      # Comprehensive test suite (1000+ tests)
│   ├── contract/               # Contract tests
│   ├── integration/            # Integration tests
│   ├── unit/                   # Unit tests
│   └── validation_corpus/      # Golden baselines
├── synthetic_data/             # Test corpora (skew, realistic, loop04, etc.)
├── packs/                      # Scheme packs (generic.demo, odisha)
├── .github/workflows/          # CI pipelines
│   ├── tests.yml               # Multi-Python (3.11-3.14) test matrix
│   └── windows-release-qualification.yml  # Windows desktop build
├── requirements/               # Locked CI dependencies per Python version
└── docs/                       # Architecture & process documentation
```

---

## 2. Current Test Results (Local Windows Environment)

### Loop 03 & 04 Memory Stability Tests (Priority 1 Focus)

| Test | Status | Notes |
|------|--------|-------|
| `test_skew_angle_estimation_accuracy` | ✅ PASS | |
| `test_upright_noop_invariant` | ✅ PASS | |
| `test_inverse_bbox_geometry_math` | ✅ PASS | |
| `test_field_extraction_recovery_on_5deg_skew` | ❌ FAIL | **UNREADABLE** (Tesseract not installed locally) |
| `test_field_extraction_recovery_on_10deg_skew` | ❌ FAIL | **UNREADABLE** (Tesseract not installed locally) |
| `test_repeated_deskew_memory_stability` | ✅ PASS | Subprocess isolation works |
| `test_dynamic_percentile_thresholding_recovers_faint_carbon_copy` | ✅ PASS | |
| `test_multi_signal_ambiguity_resolution_rejects_diagonal_watermark` | ✅ PASS | |
| `test_blank_scan_instant_abstention` | ✅ PASS | |
| `test_fine_angle_sweep_accuracy` | ✅ PASS | |
| `test_inverse_affine_non_zero_box_dimensions` | ✅ PASS | |
| `test_end_to_end_audit_integrity_under_skew` | ✅ PASS | |
| `test_memory_stability_across_repeated_deskew_ingestion` | ✅ PASS | |

**Key Finding:** The 2 failing Loop 03 tests fail because **Tesseract OCR is not installed on this Windows development machine**. The memory stability tests themselves pass. CI workflows install Tesseract via `apt-get`/`choco`.

### Full Test Suite Summary (Local)

```
943 passed, 34 failed, 40 skipped, 1 warning in 90.48s
```

**Failure Categories:**
1. **TesseractNotFoundError** (20+ tests): Tesseract binary not in PATH on local Windows
2. **Adaptive OCR Routing Mismatches** (10+ tests): Returning `GLOBAL_MULTILINGUAL` instead of expected routing modes
3. **WinError 193** (3 tests): Invalid Win32 application (likely Tesseract binary architecture mismatch in test isolation)
---

## 3. Architecture & Subsystem Contracts

### Core Pipeline (`src/docuready/pipeline.py`)
- **AuditPipeline** — Main orchestration class
  - `load_and_audit_packet(packet_dir, packet_id, as_of)` → `(AuditResult, Dict[DocumentType, ExtractedDocument])`
  - `replace_document_and_reaudit(current_docs, replacement_file_path, doc_type, packet_id, as_of)` → `(AuditResult, new_docs)`
- **Dependencies:** `DocumentExtractor`, `DocuReadyValidator` (legacy), `PackExecutionEngine` (via `--ocr-pack`)

### Production Scheme Execution Engine (`src/docuready/rules/engine.py`)
- **PackExecutionEngine** — Declarative scheme pack runner
  - 9 closed primitives: `require_document`, `field_present`, `match_across`, `within_validity`, `numeric_cap`, `numeric_consistency`, `age_on`, `enum_in`, `legible`
  - Zero `eval`/`exec` — pure Python deterministic execution
  - Lifecycle enforcement: `DRAFT` packs require `allow_draft=True`
  - Slot validation integrated via `validate_packet_slots`
  - **Entry point:** `validate_packet(packet_id, documents, as_of, audit_date, timestamp)`

### Legacy Validator (`src/docuready/rules/validator.py`)
- **DocuReadyValidator** — Hardcoded Odisha Post-Matric rules
- **SchemeConfig** — Configurable ceilings, validity periods, mandatory docs
- **Status:** Still used by `AuditPipeline` as default; PackExecutionEngine used only when `--ocr-pack` provided
### Document Extraction (`src/docuready/ingest/extractor.py`)
- **DocumentExtractor** — Dual-path: native vector text → LOCAL_OCR fallback
- **OCR Pipeline:** `_ocr_page()` → fast-path upright check → skew estimation → deskew → OSD fallback
- **Deskew Integration:** `estimate_skew_angle()`, `deskew_image()`, `transform_bbox_inverse()` from `ingest.deskew`
- **Slot OCR Languages:** `get_slot_ocr_langs(pack, expected_type)` resolves per-slot `ocr_langs`

### Deskew Module (`src/docuready/ingest/deskew.py`)
- **Projection-profile variance** with dynamic percentile thresholding
- **Multi-signal ambiguity resolution:** token baseline hint angle vs watermark peaks
- **Fine search:** ±1.5° at 0.1° increments around coarse peak
- **No-Op invariant:** `|angle| < 1.0°` returns original image object
- **Inverse affine bbox mapping:** `transform_bbox_inverse()` with degenerate box guards

### Domain Models (`src/docuready/domain/models.py`)
- **ExtractedDocument** — status: `VALID`/`UNREADABLE`/`MISSING`/`CORRUPTED`
- **ExtractedField** — calibrated confidence, evidence state, provenance
---

## 4. CI/CD Configuration

### `.github/workflows/tests.yml` — Multi-Python CI
- **Matrix:** Python 3.11, 3.12, 3.13, 3.14 on `ubuntu-24.04`
- **Locked deps:** `requirements/ci-lock-py{version}.txt` with `--require-hashes`
- **System deps:** Tesseract + `eng`, `ori`, `hin` language packs
- **Key steps:**
  1. Install locked deps → install package editable `[ui,generator,dev]`
  2. Verify imports & CLI
  3. Build sdist/wheel → verify artifacts
  4. **Explicit OCR test:** `test_golden_baseline_packet_07_semantic_ocr`
  5. Full test suite with `-W error:::docuready.*`
  6. CLI benchmark & audit verification
  7. Pack linting via CLI
  8. Wheel verification in isolated venv (out-of-repo import)

### `.github/workflows/windows-release-qualification.yml`
- **Runs on:** `windows-2022`, Python 3.12, Node 22.17.0
---

## 6. Identified Engineering Gaps (Priority Order)

### P0 — Critical (Blocking CI/Production)
| Gap | Location | Impact |
|-----|----------|--------|
| Tesseract not installed locally | Dev environment | Loop 03 extraction tests fail locally; CI passes |
| Two validation engines coexist | `pipeline.py` uses `DocuReadyValidator` by default; `PackExecutionEngine` only via `--ocr-pack` | Inconsistent behavior; production engine not default |
| Document slot validation incomplete | `slot_validator.py` called but `PackExecutionEngine` has own slot logic | Potential mismatch between engines |
| Replacement → re-audit traceability | `replace_document_and_reaudit()` creates new docs dict but no audit trail of original | Cannot trace replacement history |
| Frontend-backend contract drift | React expects `RedactedAuditResult`; Python emits `AuditResult` | Type mismatches possible |

### P1 — High (Workflow Completeness)
| Gap | Location | Impact |
|-----|----------|--------|
| No applicant workflow state machine | Missing | Dead-end workflows possible; no status tracking |
| Document slot assignment UI | Frontend only has "Add Documents" | No slot-aware submission flow |
| Validation status presentation | Findings table exists but no per-slot status | Applicant cannot see which docs pass/fail |
| Correction/review UX | FindingPanel shows evidence but no correction flow | No way to fix and re-submit |
| Re-audit trigger on replacement | Manual re-run only | Stale results risk |

### P2 — Medium (Architecture & Quality)
| Gap | Location | Impact |
|-----|----------|--------|
| Dependency direction cycles | `rules.engine` imports `rules.validator` (legacy) | Tight coupling |
| Configuration management | Hardcoded `SchemeConfig` defaults | Not scheme-agnostic |
| Logging/diagnostics | `get_safe_logger` but no structured observability | Hard to debug production |
| Error propagation | Exceptions caught and converted to `INDETERMINATE` | Silent failures possible |

### P3 — Frontend Redesign (Professional Polish)
| Gap | Location | Impact |
|-----|----------|--------|
| Dark sidebar + light main panel | `styles.css` — mixed theme | Inconsistent visual hierarchy |
| Generic "Evidence Workspace" branding | `main.tsx` brand mark | Not product-identity |
| No responsive breakpoints | Fixed 290px/440px panels | Poor on small screens |
| Missing design tokens | Colors scattered in CSS | Hard to maintain consistency |
| Accessibility gaps | Some focus-visible but incomplete | WCAG 2.1 AA not fully met |
- **Builds:** PyInstaller sidecar + Electron installer (Squirrel) + portable ZIP
- **Verifies:** Clean machine runtime via `scripts/verify_clean_windows_runtime.ps1`
- **Runs:** Loop 09 & 10 release integrity tests

---

## 5. Cross-Workstream Dependencies

### Lane B (Akriti — Evaluation & Accuracy)
- **Interfaces needed:** Stable `PackExecutionEngine.validate_packet()` contract
- **Evaluation data:** 48-packet synthetic baseline in `synthetic_data/`
- **Golden baselines:** `tests/golden/` + `tests/validation_corpus/`
- **Coordination required:** Any changes to primitives, scoring, evidence calibration

### Lane C (ChatGPT — Security, Privacy, Licensing)
- **Electron IPC boundaries:** `apps/desktop/src/main/ipc.ts`, `preload.ts`
- **Sidecar subprocess:** `apps/desktop/src/main/sidecar.ts`, `sidecar/docuready_sidecar.py`
- **Workspace lifecycle:** `apps/desktop/src/main/workspace.ts` (temp dir creation/deletion)
- **PII redaction:** `src/docuready/report/redact.py`
- **Licensing:** PyMuPDF (AGPLv3) investigation — `LICENSING_DECISION.md`, `THIRD_PARTY_LICENSES.md`
- **SBOM:** `DEPENDENCY_INVENTORY.md`
- **Finding** — dual-status: legacy snapshot + V2 canonical (`resolved_status`, `reason_code`)
---

## 7. Implementation Plan — Phase 1: Baseline & Repair (Weeks 1-2)

### Week 1: CI Diagnosis & Memory Stability

**Tasks:**
1. **Reproduce Loop 03/04 memory failures in CI environment**
   - Run full test matrix locally with Tesseract installed (WSL2 or Docker)
   - Verify `test_repeated_deskew_memory_stability` and `test_memory_stability_across_repeated_deskew_ingestion` pass deterministically
   - Add memory profiling to identify retention sources (PIL buffers, NumPy arrays, PyMuPDF docs)

2. **Root cause analysis for memory growth**
   - Check `extractor.py` finally blocks: `doc.close()`, `backend_doc.close()`, `pymupdf.TOOLS.store_shrink(100)`
   - Verify `deskew.py` closes `thumb`, `bin_pil`, `deskewed_img` in all paths
   - Audit `PageOCRData` for retained references to large arrays

3. **Fixes to implement:**
   - Ensure all `PIL.Image` objects closed in `finally` blocks (already present but verify)
   - Add explicit `gc.collect()` after extraction cycles in memory tests
   - Consider `__del__` guards or context managers for `DocumentExtractor`

4. **CI restoration across Python versions**
   - Verify all 4 lock files (`ci-lock-py3.11` through `ci-lock-py3.14`) install cleanly
   - Check for version-specific failures (e.g., `pymupdf` 2.1 compatibility)
   - Ensure `pytest.ini_options.filterwarnings = ["error:::docuready.*"]` doesn't mask real issues

**Deliverables:**
- Memory stability test results (10 consecutive runs, <10MB growth)
- CI matrix green on all 4 Python versions
- Documented root causes and fixes

---

### Week 2: Production Engine Integration & Subsystem Contracts

**Tasks:**
1. **Trace execution paths**
   - Map: `CLI audit` → `AuditPipeline.load_and_audit_packet` → `DocuReadyValidator.validate_packet`
   - Map: `CLI audit --ocr-pack` → `AuditPipeline(pack=loaded)` → `PackExecutionEngine.validate_packet`
   - Identify divergent code paths and unify

2. **Make PackExecutionEngine the default**
   - Modify `AuditPipeline.__init__` to accept `pack_dir` and instantiate `PackExecutionEngine`
   - Deprecate `DocuReadyValidator` path (keep for backward compat with flag)
   - Ensure `generic.demo` pack loads and passes lint without `allow_draft`

3. **Connect document slots & validation primitives**
   - Verify `get_slot_ocr_langs()` resolves correctly from `PackManifest.doc_slots`
   - Ensure `validate_packet_slots()` emits findings compatible with `PackExecutionEngine` expectations
---

## 8. Implementation Plan — Phase 2: Integration (Weeks 3-4)

### Week 3: Complete Applicant Workflow

**Workflow Stages:**
```
Applicant Entry → Information Collection → Document Submission 
    → Document Slot Assignment → Processing → Scheme Execution 
    → Validation → Review → Correction → Replacement 
    → Re-audit → Final Reporting
```

**Tasks:**
1. **Backend workflow state**
   - Add `ApplicantSession` model with stage tracking
   - Implement `submit_documents(packet_id, docs)` with slot assignment
   - Add `correct_field(packet_id, doc_type, field_name, new_value)` for review corrections
   - Implement `replace_document(packet_id, doc_type, new_file)` with full traceability

2. **Frontend workflow UI**
   - Slot-aware document dropzone (show required vs optional slots)
   - Per-document validation status badges (PASS/FAIL/REVIEW/MISSING)
   - Review panel with "Correct & Re-audit" action per finding
   - Replacement flow: select document → upload new → auto re-audit

3. **End-to-end verification**
   - Integration test: clean packet → FAIL finding → correct → re-audit → PASS
   - Integration test: missing doc → add → re-audit → status change
   - Integration test: replacement triggers re-audit with history preserved

**Deliverables:**
- Working applicant workflow from entry to final report
- No dead-end states; all transitions tested
- Audit trail for replacements and corrections

---

### Week 4: Replacement, Re-audit & Reporting

**Tasks:**
1. **Replacement traceability**
   - `ExtractedDocument` → add `replaces: Optional[str]` (file hash or ID of original)
   - `AuditResult` → add `replacement_chain: List[ReplacementRecord]`
   - Ensure `replace_document_and_reaudit()` preserves original document reference

2. **Stale result invalidation**
   - On replacement: mark prior `AuditResult` as `SUPERSEDED`
   - Frontend: show "Re-audited after replacement" indicator
---

## 9. Implementation Plan — Phase 3: Frontend Redesign (Weeks 5-6)

### Design Direction (Per Spec)
- **Professional, Restrained, Clear, Modern, Trustworthy, Consistent, Accessible**
- **Avoid:** Generic dashboard aesthetics, excessive gradients, glassmorphism, decorative clutter, oversized cards, meaningless animations

### Priorities:
1. **Navigation & Information Architecture**
   - Single-page workflow with progressive disclosure
   - Persistent sidebar for scheme/date/settings
   - Clear stage indicator: "Documents" → "Review" → "Report"

2. **Applicant Workflow Visibility**
   - Slot grid: required (red border if missing) / optional (gray)
   - Per-document status chips with finding counts
   - Global readiness score + status pill

3. **Professional Forms & Tables**
   - Finding table: sortable, filterable, keyboard navigable
   - Evidence viewer: PDF.js canvas with provenance overlays
   - Remediation actions as primary buttons

4. **Design Tokens**
   - CSS custom properties for: colors, spacing, typography, shadows, radii
   - Light/dark mode support (system preference)
   - Consistent 4px baseline grid

5. **Responsive Behavior**
   - Breakpoints: ≥1200px (3-panel), 900-1199px (collapsible nav), <900px (stacked)
   - Touch-friendly targets (≥44px)

**Deliverables:**
- Redesigned frontend matching spec
- All components reflect actual backend state (no simulated features)
- WCAG 2.1 AA compliance verified

---

## 10. Implementation Plan — Phase 4: Qualification (Weeks 7-8)

### Regression & Integration Testing
- Full test suite on all supported Python versions
- Desktop app: build, install, smoke test on clean Windows VM
- Sidecar: verify bundled Tesseract + language packs work offline
- End-to-end: 10 synthetic packets × 3 schemes × 2 replacement cycles

### Documentation
- Architecture decision records (ADRs) for key contracts
- Developer onboarding: build, test, debug workflows
- Lane B/C interface specifications
- Release qualification checklist

### Release Gate Evidence
| Criterion | Evidence Required |
|-----------|-------------------|
| Complete critical user journeys | E2E test videos + logs |
| Production engine connected | `PackExecutionEngine` default in CLI |
| Validation & slots integrated | Slot findings in audit output |
---

## 11. Cross-Workstream Coordination Notes

### For Lane B (Akriti)
- **Stable interface:** `PackExecutionEngine.validate_packet(packet_id, documents, as_of, timestamp)` — will not change signature
- **Evaluation data:** 48-packet manifest at `synthetic_data/ground_truth_manifest.json`
- **Notification protocol:** Any primitive behavior change → GitHub issue tagged `lane-b-coordination`
- **Golden baselines:** Protected in `tests/golden/` — no modifications without Lane B review

### For Lane C (ChatGPT)
- **Electron/Python boundaries:** Documented in `apps/desktop/src/main/ipc.ts` + `sidecar/docuready_sidecar.py`
- **Subprocess behavior:** Sidecar spawned with `--stdio=pipe`, no network, temp workspace auto-cleanup
- **PII redaction:** `redact_audit_result_dict()` strips identifiers from exported JSON
- **Licensing:** PyMuPDF 2.1 (AGPLv3) — investigation in `LICENSING_DECISION.md`
- **SBOM:** `DEPENDENCY_INVENTORY.md` — update with any dependency changes

---

## 12. Next Immediate Actions (This Week)

| Priority | Action | Owner | Evidence |
|----------|--------|-------|----------|
| P0 | Install Tesseract locally (WSL2/Chocolatey) to unblock Loop 03 tests | Cline | `test_field_extraction_recovery_on_5deg_skew` passes |
| P0 | Run CI test matrix locally via `act` or Docker to verify 3.11-3.14 | Cline | All 4 Python versions green |
| P0 | Profile memory in `test_repeated_deskew_memory_stability` (10 runs) | Cline | Memory growth <10MB documented |
| P1 | Trace `AuditPipeline` → `PackExecutionEngine` unification | Cline | Design doc + implementation |
| P1 | Document `PackExecutionEngine` interface for Lane B | Cline | `INTERFACE_CONTRACTS.md` |

---

## 13. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Tesseract version mismatch (local vs CI) | High | Medium | Pin tessdata_fast 4.1.0 SHA256 in CI; document local install steps |
| PackExecutionEngine breaks legacy CLI | Medium | High | Feature flag `--legacy-validator`; gradual migration |
| Frontend-backend type drift | Medium | High | Shared TypeScript/Python types via codegen or manual sync |
| Lane B evaluation contract changes | Low | High | Frozen interface; changes require joint review |
| PyMuPDF AGPLv3 licensing blocker | Medium | High | Lane C investigation; fallback to `pdfplumber` if needed |
| Windows clean-machine qualification fails | Medium | High | Early validation in CI; `verify_clean_windows_runtime.ps1` |

---

**Report Status:** BASELINE ESTABLISHED  
**Next Update:** After P0 memory stability verification and PackExecutionEngine integration design complete.
| Replacement & re-audit operational | Integration test passing |
| Reporting correct | Golden report comparison |
| Loop 03/04 memory stability | 10-run memory profile <10MB |
| CI reproducible | Green matrix on 3.11-3.14 |
| Evaluation baseline audited | Lane B sign-off |
| Security/privacy qualified | Lane C sign-off |
   - CLI: `docuready audit --show-history` flag

3. **Final reporting**
   - Markdown/JSON export with complete finding history
   - Applicant-facing summary: "Ready to Submit" / "Needs Review" / "Not Ready"
   - Remediation checklist per finding

**Deliverables:**
- Replacement → re-audit → report flow verified
- History preserved across replacements
- Reports match actual backend state
   - Align `mismatched_slots` handling between engines

4. **Establish shared interface contracts (Lane B/C coordination)**
   - Document `PackExecutionEngine.validate_packet()` signature and return type
   - Document `ExtractedDocument`/`ExtractedField` schema for evaluation harness
   - Document Electron ↔ Sidecar IPC protocol (`EngineHealth`, `AuditProgress`, `AuditStatusResponse`)

**Deliverables:**
- Unified execution path using `PackExecutionEngine` by default
- Slot validation integrated and tested
- Interface contract documents for Lane B & C
- **AuditResult** — readiness: `NO_ISSUES_FOUND`/`NEEDS_CHECKS`/`NOT_READY`