# NIRMAN 6.0 — Security & Licensing Report

**Branch:** `integration/final-release-stabilization` (`Smarak-padhi/Nirman_6.0`)  
**Upstream Target:** `NirmanSilicon/Nirman_6.0:algoryxz`

---

## 1. Security & Privacy Review (`PASS` on Technical Controls)

1. **Secret & Credential Scan:**
   - Executed `git grep` across tracked files for AWS keys (`AKIA...`), GitHub PATs (`ghp_...`, `github_pat_...`), and PEM private keys (`-----BEGIN ... PRIVATE KEY-----`).
   - Result: **0 matches**.
2. **File Upload, ZIP & Workspace Isolation:**
   - `WorkspaceManager` enforces magic-byte signature validation (`validateFileSignature`), non-empty/max-size bounds (`validateFileSize`), path-traversal blocking (`getDocumentContent`, `stageWorkflowDocuments`), and bounded ZIP extraction (`extractZipSafely`).
   - Python `BatchPacketWorkspace` (`src/docuready/ingest/packet_workspace.py`) isolates per-applicant staging directories and delegates ZIP intake to `safe_extract_zip`.
3. **PII & Internal-Path Redaction:**
   - `redact_audit_result_dict`, `redact_text_pii`, and `readiness_report.py` (`render_applicant_report`, `render_reviewer_report`, `render_technical_report`) redact applicant PII and local filesystem paths.
   - Sidecar IPC (`sidecar/docuready_sidecar.py`) maps internal errors to structured codes (`SESSION_EXPIRED`, `WORKSPACE_VIOLATION`, `UNSUPPORTED_METHOD`, `UNSUPPORTED_SCHEME`, `INVALID_REQUEST`, `REQUEST_FAILED`) without leaking raw exception text or local paths.
4. **Desktop Sandbox & IPC Security:**
   - Strict CSP (`getContentSecurityPolicy`), IPC sender validation (`validateIpcSender`), and `nodeIntegration: false` / `contextIsolation: true` verified in `apps/desktop/tests/security.test.ts`.

---

## 2. Dependency & Licensing Review (`C-LIC-01`: `BLOCKED` / Pending Legal Clearance)

- **Package:** `pymupdf==2.1` (pinned in `pyproject.toml:38`, installed in Python 3.12 environment).
- **`pip show pymupdf` Output:**
  - `Author:` Artifex (`support@artifex.com`)
  - `License:` `Dual Licensed - GNU AFFERO GPL 3.0 or Artifex Commercial License`
  - `Requires:` `networkx`, `numpy`, `onnxruntime`, `psutil`, `pymupdf-layout`, `pymupdf4llm`, `pymupdf_layout`, `pyyaml`, `tabulate`
- **Impact & Gate Status:**
  - `PyMuPDF` (`fitz`) is bundled into `sidecar/dist/docuready_sidecar` and `DocuReady-win32-x64` / `DocuReady-0.1.0-Setup.exe`.
  - **Status:** **BLOCKED** for public/external binary distribution until organizational/legal counsel grants AGPLv3 compliance clearance, acquires an Artifex Commercial License, or approves replacing `pymupdf` with a permissively licensed PDF backend.
