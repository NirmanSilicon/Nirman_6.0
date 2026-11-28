# NIRMAN 6.0 — HACKNATION 2026
## Team `algoryxz` · DocuReady

DocuReady is an applicant-side document-readiness assistant for scholarship and public-benefit applications. It is intended to help applicants and assisted-service operators review document completeness, extraction results, cross-document consistency, and source evidence before submission.

> **Product boundary:** DocuReady is not a government portal, sanctioning authority, legal adviser, fraud detector, or eligibility predictor. A clean pre-check does not guarantee acceptance by a government scheme or payment of a benefit.

## Product surfaces

| Surface | Purpose | Link |
|---|---|---|
| Public website | Informational showcase of the product and workflow; it does not process applicant documents | [DocuReady website](https://docu-ready-steel.vercel.app/#workflow) |
| Desktop application | Local document intake, extraction, evidence review, findings and report workflow | [Canonical DocuReady source](https://github.com/Algoryxz/DocuReady) |
| NIRMAN submission repository | Team governance, integration records, evidence and competition submission | [This repository](https://github.com/Smarak-padhi/Nirman_6.0/tree/algoryxz) |

The desktop executable is a separate release artifact. Do not infer that a downloadable installer, packaged OCR runtime, or clean-machine qualification exists from source-code presence alone. Record the exact build, commit and SHA-256 when publishing a candidate.

## Team workflow

- **Team fork:** [Smarak-padhi/Nirman_6.0](https://github.com/Smarak-padhi/Nirman_6.0)
- **Shared branch:** `algoryxz`
- **Organizer repository:** [NirmanSilicon/Nirman_6.0](https://github.com/NirmanSilicon/Nirman_6.0)
- **Final organizer PR target:** the assigned `algoryxz` branch, not `main`.

Contributors work on individual branches and submit focused pull requests to the shared branch. Review the full diff, tests, evidence provenance and scope before merging. Never force-push or rewrite shared history.

See [CONTRIBUTING.md](CONTRIBUTING.md), [PROJECT_RULES.md](PROJECT_RULES.md), and [DEVELOPMENT_WORKFLOW.md](DEVELOPMENT_WORKFLOW.md).

## Current integration state

Consolidated onto `Smarak-padhi/Nirman_6.0:algoryxz`:

- **Akriti (PR #2 — Integrated):** Lane B independent evaluation reports, Tesseract 5.5.5 evidence, and all 8 published review handoffs (`docs/validation/lane-b/review-handoff/`).
- **Susmita (PR #3 & PR #1 — Integrated; PR #6 — Deferred for Adaptation):** S1.0 domain/evidence specs (`SUSMITA_S1_DOMAIN_EVIDENCE_SPEC.md`, `SUSMITA_WEBSITE_EVIDENCE_UX_HANDOFF.md`) and public website redesign (`site/`). S1.0 remains **Submitted — Awaiting Review**. PR #6 (`feat/susmita-desktop-redesign`) is deferred for targeted adaptation so Deeptiman's A5/A6 applicant workflow contracts are preserved.
- **Deeptiman (PR #4 — Integrated):** DocuReady 2.0 baseline, A1–A6 engineering, `PackExecutionEngine`, applicant workflow UI, and `.github/workflows/` CI/CD.
- **Smarak (PR #5 + B1–B3, B6 — Integrated):** Docs reconciliation, Indic-script name normalization (B1), Indic applicant-name extraction (B2), PyInstaller Tesseract bundling (B3), `.gitattributes` binary/LF protection (B6), and `algoryxz` CI triggers.

See [docs/INTEGRATION_DECISIONS.md](docs/INTEGRATION_DECISIONS.md), [PROJECT_STATUS.md](PROJECT_STATUS.md), and [INTEGRATION_PLAN.md](INTEGRATION_PLAN.md) for owners, blockers, and pending governance approvals (B4 Aadhaar security review, B7 PyMuPDF AGPLv3 clearance, Phase 3 baseline).

## Setup, testing & CI/CD

- **Python backend:** `pip install -e .` and `python -m pytest`
- **Desktop app:** `cd apps/desktop && npm ci && npx tsc --noEmit && npm test`
- **GitHub Actions:** `.github/workflows/tests.yml` (Python 3.11–3.14 matrix) and `.github/workflows/deeptiman-fast-ci.yml` trigger on `algoryxz`.

## Engineering and evidence principles

1. Preserve original evidence, golden files and expected hashes. Never rewrite a baseline to make a test pass.
2. Keep raw OCR text, normalized values, confidence, provenance and human-review state distinguishable.
3. Missing, unreadable and ambiguous values are not automatically contradictions. Uncertain results must remain reviewable.
4. Do not claim “100% offline” or “zero network traffic” without a defined, reproducible disconnected-network test. Use bounded, evidence-backed privacy statements.
5. Review dependency licences before distribution; specifically resolve the PyMuPDF/AGPL implications for the intended packaging model.
6. Treat synthetic evaluation results as synthetic. Do not generalize them into real-world accuracy claims.
7. Keep security/privacy approval separate from engineering implementation approval, especially for Aadhaar-related filtering.

## Key project documents

- [Product requirements](PRD.md)
- [Technical requirements](TRD.md)
- [Architecture](ARCHITECTURE.md)
- [Decision records](DECISIONS.md)
- [Project status](PROJECT_STATUS.md)
- [Integration plan](INTEGRATION_PLAN.md)
- [Testing strategy](TESTING_STRATEGY.md)
- [Development workflow](DEVELOPMENT_WORKFLOW.md)
- [Integration decisions](docs/INTEGRATION_DECISIONS.md)
- [Lane B review handoffs](docs/validation/lane-b/review-handoff/)

## Document Consistency & Scheme Requirement Rules Engine

DocuReady evaluates uploaded document packets using deterministic cross-document consistency rules (applicant name, date of birth, declared vs. certified income, certificate reference numbers, and bank IFSC/account matching) alongside scheme-specific mandatory document checks (`packs/`). Certificate validity checks (`RULE-EXP-01`) operate as a conservative operational heuristic rather than a legal determination.

## Verified Benchmarks

All evaluation metrics reported for DocuReady are measured on synthetic and de-identified benchmark corpora (`synthetic_data/`, `tests/validation_corpus/`). Synthetic results **do not represent field portal acceptance guarantees**.

## Advisory Disclaimer

DocuReady is a local **pre-submission** document-readiness assistant. DocuReady is **not an official government portal**, sanctioning authority, legal adviser, or eligibility predictor. Applicants must follow the current official scheme notification, portal instructions, and document requirements.
