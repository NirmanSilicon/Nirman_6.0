# NIRMAN 6.0 — Loop 4 Corpus Provenance & Privacy Report

**Audit Commit:** `23172c156e940c30e332a360c731242edc7e2df6`  
**Scope Inspected:** `synthetic_data/`, `research/`, `eval/`, `evidence/`, `screenshots/`, `packs/`, `tests/fixtures/`

## 1. Corpus Inventory & Classification

| Directory | Files | Size (MB) | Manifests | Classification | Provenance Status |
|---|---:|---:|---:|---|---|
| `synthetic_data/` | 1,227 | 52.39 | 7 | Synthetic generated PDFs (`1,216` PDFs) | **VERIFIED** (`ground_truth_manifest.json`, `REALISTIC_CORPUS_MANIFEST.json`, `loop04`–`loop07` manifests) |
| `research/` | 1,359 | 59.72 | 37 | Mixed: synthetic OCR/eval assets + public `DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` (5×) | **PARTIALLY VERIFIED** (synthetic assets verified; `DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` redistribution license **UNVERIFIED**) |
| `eval/` | 52 | 3.84 | 3 | Synthetic Indic OCR evaluation (`eval/t4_2_indic_ocr/v1.0.0/`) | **VERIFIED** (`manifest.json`, `font_provenance.json`) |
| `evidence/` | 42 | 0.74 | 9 | Internal B1/OCR build & track manifests | **VERIFIED** |
| `screenshots/` | 21 | 2.21 | 0 | UI/product PNG screenshots | **UNVERIFIED** (no manifest; retained pending review) |
| `packs/` | 5 | 0.04 | 0 | YAML scheme packs (`generic.demo`, `odisha.subhadra`) | **VERIFIED** (project-authored scheme definitions) |

## 2. Privacy & PII Scan Results (Local Scan, Redacted)

- Scanned extractable PDF text (via PyMuPDF) and `.txt`/`.json`/`.md`/`.csv` across `synthetic_data/`, `research/`, `eval/`, `evidence/`, and `tests/fixtures/`:
  - `aadhaar_like` (12-digit patterns): `39` file hits — all in `research/` synthetic fixtures, timestamps, and result JSON/MD logs.
  - `phone_like` (10-digit patterns): `37` file hits — synthetic bank account numbers (`SCN_I12_BANK_ACCOUNT_NO_MISMATCH/bank_passbook.pdf`) and `research/` synthetic/environment JSONs.
  - `email_like`: `7` file hits — `research/loop32/commit_inventory.json` and institutional addresses inside `DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` (loops 14–18).
- **Citizen PII Exposure:** None detected.
- **Redistribution Rights:** Public reference PDF `DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` and unmanifested `screenshots/` remain **UNVERIFIED** for third-party redistribution.
