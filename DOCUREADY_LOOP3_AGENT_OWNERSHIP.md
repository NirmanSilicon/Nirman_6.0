# DocuReady × NIRMAN 6.0 — Loop 3 Agent Ownership & File Matrix

**Repository:** `Smarak-padhi/Nirman_6.0`  
**Branch:** `Smarak`  
**Loop 3 Lead:** Integration Lead & Engineering Coordinator  

## Parallel Agent Roster & Owned Files

| Agent | Role | Owned Files | Verification Scope |
|---|---|---|---|
| **Agent 1 (Lead)** | Integration Lead, Baseline Audit, Sidecar/UI Wiring, Packaging & Final Gate | `DOCUREADY_LOOP3_*.md`, `DOCUREADY_NIRMAN_MASTER_LOOP_LOG.md`, `apps/desktop/src/renderer/components/ResultsExperience.tsx`, `sidecar/docuready_sidecar.py` | Full `pytest`, `tsc --noEmit`, `npm test`, git push to `origin/Smarak` |
| **Agent 2** | Real Evidence Explorer & Provenance Navigation | `apps/desktop/src/renderer/components/EvidenceExplorerPanel.tsx`, `apps/desktop/tests/evidenceExplorer.test.ts` | `npx tsc --noEmit` (0 errors), `evidenceExplorer.test.ts` (9/9 passed) |
| **Agent 3** | Multi-Applicant Batch Workspace & Isolation | `src/docuready/ingest/packet_workspace.py`, `tests/test_packet_workspace.py` | `tests/test_packet_workspace.py` (19 passed) |
| **Agent 4** | Scheme Governance & Rule Versioning | `src/docuready/rules/governance.py`, `tests/test_scheme_governance.py` | `tests/test_scheme_governance.py` (13 passed) |
| **Agent 5** | 3-Perspective Reporting & PII Redaction | `src/docuready/report/readiness_report.py`, `tests/test_readiness_report.py` | `tests/test_readiness_report.py` (14 passed) |
| **Agent 6** | Indic OCR Evaluation & Language Quality Harness | `src/docuready/evidence/indic_eval.py`, `tests/test_indic_eval.py` | `tests/test_indic_eval.py` (9 passed) |

## Isolation & Conflict-Free Guarantee

- Each parallel subagent modified **only** its assigned module and corresponding test file.
- Shared integration points (`ResultsExperience.tsx` and `sidecar/docuready_sidecar.py`) were edited exclusively by the Integration Lead after all 5 subagents completed and passed their unit suites.
- Protected references (`Algoryxz/DocuReady` PR #103 `87e8856` / `0a69d75`, PR #104 `f962591`, `Nirman_6.0:algoryxz` `abc95e3`, Draft PR #6) remained untouched.
