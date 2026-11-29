# DocuReady × NIRMAN 6.0 — Loop 3 Baseline Audit

**Audit Timestamp:** 2026-11-29T05:41 IST  
**Repository:** `https://github.com/Smarak-padhi/Nirman_6.0.git`  
**Branch:** `Smarak`  
**Verified Starting SHA:** `0ef21ee2b0b6ef2d7f40a3c10a81eb66c95c403b`  
**Read-Only References:** `Algoryxz/DocuReady` (PR #103 `87e8856` / packaged `0a69d75`, PR #104 `f962591`), NIRMAN `algoryxz` (`abc95e3`), Draft PR #6 (`feat/susmita-desktop-redesign`).

## Existing Capabilities (Loop 1 & Loop 2)
- B1–B7 backend intelligence, ephemeral HMAC duplicate detection, evidence graph, `AuditHistoryStore` (`ACTIVE`/`SUPERSEDED`), 3-mode intake (`single_document`, `grouped_documents`, `welfare_scheme`), governed scheme catalogue (`getSchemeById` fail-closed).
- `human_corrections.py`, `batch_intake.py` (ZIP security), `readiness_report.py`, `quality_and_expiry.py`, `EvidenceExplorerPanel.tsx`, and `record_correction` sidecar/IPC wiring.

## Loop 3 Gap & Ownership Plan
1. **Agent 2 (Real Evidence Explorer & Navigation):** Enhance `EvidenceExplorerPanel.tsx` with previous/next finding & evidence navigation, jump-to-page, and explicit OCR vs normalized vs corrected display without fabricating coordinates.
2. **Agent 3 (Multi-Applicant Batch Workspace):** Create `src/docuready/ingest/packet_workspace.py` + `tests/test_packet_workspace.py` for isolated multi-applicant packet queue, status, retry, and cross-applicant isolation.
3. **Agent 4 (Scheme Governance & Rule History):** Create `src/docuready/rules/governance.py` + `tests/test_scheme_governance.py` for rule-version history, explicit approval gating (`OFFICIAL_SOURCE_VERIFIED` only), and non-auto-activation of source changes.
4. **Agent 5 (Applicant / Reviewer / Technical Reports):** Extend `src/docuready/report/readiness_report.py` + `tests/test_readiness_report.py` with `render_applicant_report()`, `render_reviewer_report()`, and `render_technical_report()` (plus PII redaction).
5. **Agent 6 (Indic OCR Evaluation Harness):** Create `src/docuready/evidence/indic_eval.py` + `tests/test_indic_eval.py` for reproducible CER/WER/field-accuracy/normalization evaluation separating synthetic vs real-world results.
6. **Integration Lead (Agents 1, 7, 8, 9, 10):** Sidecar/IPC wiring for batch workspace + 3-perspective report export, PyInstaller sidecar + Electron Forge Windows packaging (`apps/desktop/out/DocuReady-win32-x64`) so `test_loop09` & `test_loop10` can actually execute and be verified honestly, full Python + Desktop test runs, and Loop 3 closeout reports.
