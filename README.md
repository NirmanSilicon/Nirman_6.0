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

As of 29 November 2026:

- The shared branch contains the initial NIRMAN governance, product requirements, architecture, decision and agent-workflow documents.
- Akriti's Lane B evaluation/evidence package is available for review in [PR #2](https://github.com/Smarak-padhi/Nirman_6.0/pull/2).
- Susmita's S1.0 domain/evidence specification and website UX handoff are available for review in [PR #3](https://github.com/Smarak-padhi/Nirman_6.0/pull/3). S1.0 remains **Submitted — Awaiting Review**.
- Deeptiman's DocuReady source snapshot and Lane A engineering work are proposed in [PR #4](https://github.com/Smarak-padhi/Nirman_6.0/pull/4).
- Susmita's desktop renderer and public website redesigns are separate change sets and require coordinated review against the current engineering baseline.
- These PRs are not yet merged. Do not describe the shared branch as containing the full integrated application until the integration is complete and verified.

See [PROJECT_STATUS.md](PROJECT_STATUS.md) and [INTEGRATION_PLAN.md](INTEGRATION_PLAN.md) for current owners, blockers and merge gates.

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
- [Lane B review handoffs](docs/validation/lane-b/review-handoff/) (after PR #2 is integrated)

## Disclaimer

DocuReady assists with applicant-side preparation only. Applicants must follow the current official scheme notification, portal instructions and document requirements. The team does not represent that the software can establish document authenticity or determine legal eligibility.
