# NIRMAN 6.0 — Loop 7 Licensing & Provenance Report

**Evaluated Commit SHA:** `858a9ab4dc248d4c2dbfca635da929272f161cf2` (`Smarak`)

## 1. PyMuPDF Licensing (`C-LIC-01`)
- **Status:** **BLOCKED** pending organizational/legal decision.
- **Installed Version & Metadata:** `pymupdf==2.1` (`Dual Licensed - GNU AFFERO GPL 3.0 or Artifex Commercial License`, Author: Artifex; requires `networkx`, `numpy`, `onnxruntime`, `psutil`, `pymupdf-layout`, `pymupdf4llm`, `pymupdf_layout`, `pyyaml`, `tabulate`).
- **Engineering vs. Legal:** `LICENSING_DECISION.md` retains PyMuPDF for extraction/bbox parity (PDFium `get_words()` raises `NotImplementedError`) and explicitly notes that a separate process/stdio boundary or Apache-2.0 repo license does not avoid AGPLv3 analysis.

## 2. Corpus Redistribution Clearance
- `synthetic_data/`, `eval/`, `evidence/`, `packs/`: **VERIFIED** (project-authored/synthetic with manifests).
- `research/loop{14..18}/corpus/DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` (5×, `1.623 MB` each): **UNVERIFIED** for third-party redistribution.
- `screenshots/` (21 PNGs, `2.21 MB`, 0 manifests): **UNVERIFIED** for provenance/redistribution.
