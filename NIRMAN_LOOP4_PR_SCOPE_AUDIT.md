# NIRMAN 6.0 — Loop 4 PR Scope Audit

**Audit Commit:** `23172c156e940c30e332a360c731242edc7e2df6` (`integration/final-release-stabilization`)  
**Upstream Base:** `06c65b4ad83a4aa250711d3e85d842264c29bb1e` (`NirmanSilicon/Nirman_6.0:algoryxz`)  

## 1. Complete Diff Statistics (`06c65b4...HEAD`)

- **Total Changed Files:** `3,295` (`3,294` Added, `1` Modified, `0` Deleted)
- **Line Delta:** `+486,672` / `-2`
- **Binary Assets:** `1,528` files (`77.97 MB`)

### File Counts by Top-Level Directory
| Directory | Files | Purpose |
|---|---:|---|
| `synthetic_data/` | 1,219 | Synthetic test packets & ground-truth corpora |
| `research/` | 1,001 | Historical Loop 11–46 OCR/benchmark research & evaluation |
| `docs/` | 554 | Architecture, loop reports, governance, and UX docs |
| `tests/` | 130 | Automated Python test suite (`1,184` collected tests) |
| `<root>` | 95 | Project config, licensing, status, and consolidation reports |
| `src/` | 60 | Core `docuready` Python package |
| `apps/` | 59 | Electron Desktop application (`apps/desktop`) |
| `eval/` | 47 | Indic OCR evaluation harness & font provenance |
| `evidence/` | 42 | B1/OCR build & track manifests |
| `scripts/` | 32 | Build, Windows qualification, and utility scripts |
| `screenshots/` | 21 | UI screenshots (`2.21 MB`) |
| `site/`, `packs/`, `presentation/`, `requirements/` | 23 | Public site, scheme packs, presentation, pip requirements |

### Top Extensions & Largest Files
- **Extensions:** `.pdf` (1,236), `.md` (920), `.py` (362), `.json` (302), `.png` (281), `.txt` (97), `.ts` (38), `.tsx` (15), `.log` (9), `.csv` (7).
- **Largest Files:** `research/loop{14..18}/corpus/DOC_EXT_01_MOSPI_NADA_GUIDE.pdf` (1.623 MB × 5 copies), `sidecar/tessdata_extra/ori.traineddata` (1.412 MB), `sidecar/tessdata_extra/hin.traineddata` (1.071 MB).
- **SHA-256 Duplicates:** `84` duplicate hash groups (`160` extra file copies, mostly `research/loop14`–`loop18` corpus PDFs/PNGs/ground-truths).

## 2. Scope & Reviewability Recommendation

- **Keep PR #115 consolidated as-is** (do not rewrite history or split during stabilization; `research/`, `synthetic_data/`, and `docs/` underpin test reproducibility and NIRMAN governance provenance).
- **Optional future hygiene (post-PR #115 or separate cleanup):** Deduplicate `research/loop14`–`loop18` repeated corpus copies via manifest references and review `screenshots/` (21 PNGs with no manifest) if upstream prefers a leaner history later.
