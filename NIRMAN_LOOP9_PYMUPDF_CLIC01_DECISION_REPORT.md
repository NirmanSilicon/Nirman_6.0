# NIRMAN 6.0 — Loop 9 PyMuPDF (`C-LIC-01`) Decision Report

**Status:** **BLOCKED — OWNER/LEGAL DECISION REQUIRED**

- **Installed Dependency:** `pymupdf==2.1` (pinned in `pyproject.toml:38`).
- **License Metadata (`pip show pymupdf`):** `Dual Licensed - GNU AFFERO GPL 3.0 or Artifex Commercial License` (Author: Artifex).
- **Distribution:** Bundled inside `sidecar/dist/docuready_sidecar` and `DocuReady-win32-x64` (`apps/desktop/out/`).
- **Engineering vs. Legal:** `LICENSING_DECISION.md` retains PyMuPDF for word-level bounding-box provenance (`PdfiumPageBackend.get_words()` raises `NotImplementedError`) and explicitly notes that a separate sidecar process/stdio boundary or Apache-2.0 repo license does not avoid AGPLv3 copyleft analysis.
- **Decision Required from Project Owner / Legal Counsel:**
  1. Approve AGPLv3 compliance for the complete distributed binary, **OR**
  2. Procure an Artifex Commercial OEM License, **OR**
  3. Authorize engineering investment to complete and qualify a permissive PDFium (`pypdfium2`) word/line clustering backend.
