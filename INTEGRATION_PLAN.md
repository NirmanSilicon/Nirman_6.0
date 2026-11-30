# NIRMAN 6.0 / DocuReady — Integration Plan
**Updated:** 29 November 2026 (IST)  
**Target repository:** `Smarak-padhi/Nirman_6.0`  
**Target branch:** `algoryxz`  
**Status:** Integration in progress — no contributor PR in this plan is treated as merged or approved.

## 1. Integration inventory

| Contributor | Branch / change set | Observed scope | Current disposition |
|---|---|---|---|
| Akriti | `akriti` @ `f2bb9e03834841b0eea0560a3f1de023176d5426` | Lane B reports, evidence artifacts, reproduction scripts, manifests and eight engineering/governance handoffs; 73 changed paths in compare | Draft [PR #2](https://github.com/Smarak-padhi/Nirman_6.0/pull/2); evidence review required |
| Deeptiman | `Deeptiman` @ `a1cbc9ff767a127fe718ca99bfd1d0ed7d1e7655` | DocuReady source snapshot, backend/sidecar, Electron app, tests, CI, engineering reports and provenance; imported snapshot claims 3,063 tracked files | Draft [PR #4](https://github.com/Smarak-padhi/Nirman_6.0/pull/4); large integration, source provenance and licensing review required |
| Susmita | `Susmita` @ `9d9d84b649db16bc84b478851610ce7ba3e9a5af` | S1.0 domain/evidence specification and website/evidence UX handoff | Draft [PR #3](https://github.com/Smarak-padhi/Nirman_6.0/pull/3); documentation only, S1.0 remains awaiting review |
| Susmita | `feat/susmita-desktop-redesign` @ `eeb57d97412ba5ed040f25f3f96b316916a9cd19` | Five desktop renderer files changed relative to Deeptiman, including DocumentNav, EvidenceViewer, FindingPanel, main renderer and styles | Review as a focused UI change set; do not merge wholesale with the base snapshot |
| Susmita | `feat/susmita-site-redesign` @ `6ad29d9580270b49e439a78a10dbc3785001dc98` | Public `site/index.html` redesign | Existing [PR #1](https://github.com/Smarak-padhi/Nirman_6.0/pull/1) targets `Deeptiman`; retarget/rebase only after reviewing its dependency and scope |
| Smarak | `Smarak` | Contribution guide, PR template, team list and submission timeline are present on this branch; compare is diverged and its commit history is not a clean current delta | Selectively reconcile documents with organizer originals; do not merge the branch wholesale |

**Branch-history note:** `Deeptiman`, `Susmita`, `Smarak`, and the two `feat/susmita-*` branches have divergent histories relative to the current `algoryxz` head. The two Susmita feature branches share the Deeptiman imported snapshot as their base and each carries a focused additional change. Avoid treating their full branch comparisons as independent complete projects.

## 2. PR review and merge sequence

### Gate 0 — protect the shared branch
- Record current `algoryxz` SHA before each merge.
- Keep all work in PRs; no force push, reset, rebase of shared history or direct unreviewed writes.
- Preserve all uncommitted/local evidence and existing branch histories.
- Review the complete changed-file list, not just commit messages or PR descriptions.

### Gate 1 — publish and verify Lane B evidence (Akriti, PR #2)
- Confirm each report references an existing artifact and exact source snapshot.
- Verify evidence hashes, input manifests, result JSON and reproducibility scripts.
- Inspect log files and check they are complete, nonempty where expected, and do not leak personal data or machine-specific secrets.
- Reconcile references to `DocuReady-live/main` @ `0e14a6ed4452c1e562da2df11df7e4f528045074` with the canonical `Algoryxz/DocuReady` source identity and current source SHA.
- Keep historical baselines immutable.
- Record the report as submitted evidence, not release approval.

### Gate 2 — publish S1.0 and UX handoffs (Susmita, PR #3)
- Review the proposed `EvidenceProvenance.page_number = None` contract change.
- Decide `RATION_CARD` semantics jointly with the relevant domain/engineering owners.
- Review the negative-control expected-outcome matrix.
- Keep S1.0 at **Submitted — Awaiting Review** until written decisions are recorded.
- Do not change backend schema or semantics merely because the specification is present.

### Gate 3 — integrate the application snapshot (Deeptiman, PR #4)
- Verify the selected source commit `9f57bb877e2fd6f76a16e30ca061fe375721027b` against canonical source repository history and the claimed import manifest.
- Reconcile the reported 3,063 source files with the compare endpoint's returned file inventory and check all excluded generated/sensitive paths.
- Review root path collisions, especially `.gitignore`, `README.md`, `CONTRIBUTING.md`, `LICENSE`, `NOTICE`, and workflow files.
- Confirm that no source code is lost or unintentionally replaced.
- Run full Python tests, desktop typecheck/tests/build, sidecar tests, and Windows packaging qualification on the exact candidate commit.
- Resolve PyMuPDF/AGPL distribution implications and all third-party notices before release.
- Merge only after engineering, security/licensing and integration checks are recorded.

### Gate 4 — apply Susmita's UI/site work
- Desktop redesign: compare the five changed renderer files against Deeptiman's base; inspect UI behavior, status semantics, accessibility, evidence overlays and test coverage.
- Website redesign: review [PR #1](https://github.com/Smarak-padhi/Nirman_6.0/pull/1), confirm its base dependency, verify CSP/no-JavaScript claims, responsive behavior, links, copy and product claims.
- Do not let website marketing copy claim capabilities that the packaged application has not demonstrated.

### Gate 5 — reconcile team governance docs (Smarak)
- Compare the Smarak branch's `CONTRIBUTING.md`, `docs/submission-timeline.md`, `.github/PULL_REQUEST_TEMPLATE.md` and `teams/README.md` with organizer originals.
- Adopt only team-specific additions that do not conflict with organizer rules.
- Keep the organizer's required final PR target: the assigned `algoryxz` branch, never `main`.

## 3. Technical work sequence after source integration

| Priority | Work package | Owner(s) | Acceptance evidence |
|---|---|---|---|
| P0 | Baseline and workspace inventory; protect golden artifacts and uncommitted changes | Smarak + Deeptiman | Fresh status, exact HEAD/remotes, tracked/untracked inventory, golden hashes |
| P1 | Indic Unicode normalization; preserve Devanagari/Odia letters and combining marks without transliteration-based identity proof | Deeptiman; Susmita contract review; Akriti independent tests | NFC/NFD, virama/nukta/vowel-mark, mixed-script and Latin regressions; resolver remains conservative |
| P2 | Applicant-name extraction for observed `APPLICANT:` labels; avoid father-name/watermark/adjacent-label overcapture | Deeptiman; Susmita contract review; Akriti evaluation | Ground-truth Track C extraction metrics, false captures/misses, provenance and confidence tests |
| P3 | Cross-document comparisons after P1/P2 stabilize | Deeptiman | Missing vs contradiction vs unreadable vs ambiguous cases; deterministic results; uncertain → REVIEW |
| P4 | Packaged OCR reproducibility | Deeptiman | Clean second build without manual copying; actual Hindi/Odia OCR in packaged Electron app; binary and traineddata hashes |
| P5 | Golden-file byte integrity | Deeptiman | Original byte hashes preserved on Windows/Linux; no regenerated expected baselines |
| P6 | Dependency pinning and licensing | Smarak + Deeptiman | Locked dependency closure, licence inventory, PyMuPDF distribution decision |
| P7 | Aadhaar watermark filtering | Security/privacy reviewer + Deeptiman | Written risk review and approval before implementation; raw OCR retained; no auto-accept; human review fallback |

## 4. Open governance blockers

- Phase 3 authoritative baseline and approval provenance remain unconfirmed.
- The seven governance documents listed in Akriti's tracker remain missing from the searched scope until original owners provide them or a formal written disposition is recorded.
- No waiver is inferred.
- The 13-artifact remediation package remains evidence submitted for review; it is not release qualification.
- Aadhaar watermark filtering has no designated security/privacy reviewer and remains unapproved.
- S1.0 remains submitted and awaiting written review.
- Do not claim full offline operation, zero network traffic, production OCR accuracy or release readiness without exact candidate evidence.

## 5. Reviewer operating model

- **Deeptiman — Engineering:** application architecture, backend, sidecar, OCR, tests, packaging, CI and technical implementation.
- **Akriti — Independent Evaluation:** evaluation corpus, independent scoring, reproduction, evidence integrity and acceptance findings.
- **Susmita — Domain / Evidence UX:** domain-rule and evidence-contract review, applicant-facing explanation and independent UX review.
- **Smarak — Security & Integration:** privacy/security architecture, retention and sensitive-data handling, dependency licensing, product acceptance criteria, scheme-source governance and shared-branch integration.

Reviewers should first evaluate the same immutable candidate build (version, source SHA, executable SHA-256, dataset and known limitations). Record findings before assigning code changes. After fixes, reviewers retest the exact new candidate.

## 6. Completion definition

The team may call the integration complete only when:
1. All intended source and documentation changes are represented on `algoryxz` through reviewed PRs.
2. No unresolved file collision or unreviewed source snapshot remains.
3. Tests and packaging checks have exact logs tied to the candidate SHA.
4. Security/privacy and licensing decisions are documented.
5. README, project status, architecture, testing and submission documentation agree with actual implementation.
6. Open blockers and limitations remain explicit; no unsupported release or accuracy claims are made.

---

## 7. `Smarak` Branch Consolidation Addendum (2026-11-29T05:10 IST)
- Canonical PR #103 (`87e8856`) and PR #104 (`f962591`) have been reconciled onto `Nirman_6.0:Smarak` alongside `algoryxz` (`abc95e3`) contributor work and Section 6 corrections.
- Open Draft PR #6 (`feat/susmita-desktop-redesign`) remains untouched and deferred for explicit review.
- `C-LIC-01` (PyMuPDF AGPLv3) and clean-machine Windows qualification remain **OPEN**.
