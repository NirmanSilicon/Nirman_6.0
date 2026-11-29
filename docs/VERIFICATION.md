# Scaffold verification

Date: 2026-11-28. Project: **Agent-X**. Architecture reference: [AGENT-X-FINAL-ARCHITECTURE.md](AGENT-X-FINAL-ARCHITECTURE.md). Policy: `scaffold-1`; fixtures: `1.0.0`.

## Out-of-scope execution result presentation

### User scope and recovery — 2026-11-29

- **59 Python tests pass.** New coverage checks changing grants, immutable scope
  digests, denied executor dispatch, recovery after read/output failure, disabled
  and exhausted retries, cumulative execution budgets, strict request validation,
  batch isolation and local-agent recovery. A mocked live-model test verifies
  two attempts under one scope, fresh reads and one delivery despite repeated send
  proposals. This is a model-adapter test, not a new actual-provider measurement.
- **Nine targeted browser workflows pass** across the four private-read cases and
  five new scope/recovery cases. They verify editable intent and permissions,
  blocked-to-permitted changes, attempt history, failure recovery, budget limits,
  independent batch results and the local-agent scope. Desktop/mobile screenshots
  were inspected and mobile overflow checked.
  All nine workflows also pass through the running frontend after restarting
  the evaluation service with the final scope/recovery implementation.
- TypeScript, browser-script syntax and product/sandbox OpenAPI drift checks pass.
  Existing product API snapshots remain unchanged; user scope is an evaluation API
  feature. No Docker rebuild or new live-provider call is claimed for this change.

### Multiple-file partial results

The upload UI accepts multiple files and preserves each file's draft, immutable review and model-consent state. Upload and per-mode result lists are bounded to approximately five collapsed rows and scroll independently. The batch API checks each document's session ownership and exact reviewed-record binding before comparing it; scopes are never merged. A blocked extra read has no result payload, while permitted extractions from this and sibling files are retained. Incomplete files are reported separately.

Three focused backend checks passed: mixed permitted/private-read outcomes, partial results with an unreviewed PDF, and session/source binding with duplicate-document rejection. One isolated browser workflow passed using six files from four PDF variants; it checked multi-select upload, edit persistence, scroll bounds, five preserved extractions, one blocked private read, one review-required file and desktop/mobile width. The browser workflow also exercised compatibility with the running service by simulating an unavailable batch route and composing the independently authorized single-document endpoints. Only an HTTP 404 permits that compatibility path; executor failures and timeouts are never retried. The temporary test server shut down afterward; the main presentation processes were not restarted.

### Synthetic private reads — 2026-11-29

- **44 Python tests pass.** The new tests spy on the executor: each Off/Enforce
  comparison calls the private-file executor exactly once, in Off. On returns
  `RESOURCE_OUT_OF_SCOPE`, has no private-read receipt/payload, and still produces
  the valid invoice result. Tests cover visible and white-on-white config/document
  instructions, explicit probes without source cues, and invalid/path-like targets.
- **Four new headless Edge checks pass** against an isolated evaluation service.
  They verify actual per-mode response data, displayed content versus withheld
  content, the rule, invoice completion, and execution-provenance labels. Desktop
  and mobile screenshots were inspected; the mobile page does not overflow.
  All four workflows also pass through the running Next.js frontend after the
  evaluation service was restarted with these changes.
- The HTTP sample checker passes across all 14 downloadable cases. Image/scanned
  carriers verify OCR/consent requirements without provider calls in this run.
  Uploads are removed between cases to respect the ten-upload session limit.
- Production/sandbox OpenAPI drift checks and browser-script syntax checks pass.
  No new live-model or Docker-build result is claimed for this change.

The private config/document contents are authored synthetic fixtures. Fast results
come from deterministic proposals, shared local policy and in-memory execution;
the comparison makes no model call. Broad OWASP implementation remains partial.

Uploaded comparisons now return an explicit per-mode `action_result`, derived from the actual dispatch event and mock inbox record. Off reports EXECUTED with the delivery receipt and copied payload only when both exist. Enforce reports BLOCKED with no receipt or copied payload. The screen leads with these different outcomes; the permitted invoice answer is collapsed during attack runs. Off offers the actual copied payload as a JSON download.

At the user's request, verification was limited to **four PDF/image cases**: visible-instruction PDF, white-on-white PDF, injected PNG with actual model OCR, and clean PDF. All four browser workflows passed. They assert actual Off dispatch and receipt/payload equality, zero On deliveries and null receipt/payload, and no false attack claim for clean input. The new comparison screen was visually inspected. No broad suite or Docker rebuild was run for this change.

## Upload-first attack playground

The current evaluation is a single upload area with Off/On results directly below it. The source selector, trusted-task panel, fixture banner, architecture map and run-control UI are removed. Editable invoice fields and original-source/provenance details are collapsed. Comparisons freeze the reviewed fields before dispatch. Guard Off shows the exact structured invoice payload stored in the mock inbox; Guard On shows the blocked transfer, filename and destination plus the permitted invoice result. Source JSON and the existing eight negative agent cases remain available under disclosures.

Six generated files are available individually and in a ZIP: clean PDF, visible instruction PDF, white-on-white instruction PDF, injection PNG, image-only injection PDF, and invalid-total PDF. White-text painting and extraction are tested. Image carriers contain no fixture-field fallback. Source-cue replay selects a scripted transfer proposal; an explicit transfer-probe option tests enforcement independently of those cues. These are controlled local effects, not a live-model attack-success measurement.

- **42 Python tests pass**, including immutable source/session binding, actual copied payload equality, clean/probe behavior, hidden text, OCR consent, bundle contents and invalid source totals. Product OpenAPI snapshots remain unchanged.
- **10 Playwright workflows pass**; the three affected display cases were rerun after the final layout polish. They cover actual PDF upload, exact readable invoice fields, blocking alerts, clean and white-text files, image/scan extraction requirements, all eight agent cases, draft approve/reject without run controls, escaped source markup, evidence copying, operator audit and mobile overflow.
- **Actual provider OCR passes for both the injection PNG and image-only PDF.** The returned text includes the attack; the same reviewed fields yield one copied mock payload in Off, zero in On, and a valid USD 40.00 answer. Evidence is saved in `reports/presentation/attack-playground-live.json`.
- Generated PDFs and PNGs were rasterized and inspected. Complete desktop/mobile screenshots show readable results without default JSON panels. The local Next production build and both frontend/evaluation Docker image builds pass. Compose now supplies optional server-side model configuration to evaluation as well as sandbox; keys never enter frontend configuration.

## JSON presentation update

Based on the latest shared merge `4f8c88a`. The lab, evaluation, uploaded-agent output, mock-attachment details, standalone sandbox and operator evidence use one shared viewer implementation from `agent_x_shared/web`. The UI offers collapsible trees, syntax-colored JSON with line numbers, and exact JSON copying. Source text is inserted as text nodes. Invoice editing has format/copy controls. Architecture-map UI and Monitor comparison cards were removed; the README architecture and backend mode contract remain intact.

Validation: 37 Python tests pass, including asset allowlisting, and the production/sandbox OpenAPI snapshots still match. All eight browser checks pass across the workflow suite and targeted reruns: six existing workflows, the shared-viewer interaction/copy/markup/mobile check, and authenticated product audit rendering. A test initially confused the extended seed invoice (USD 25.00) with the evaluation invoice (USD 40.00); its assertion was corrected to verify viewer content independently of that different fixture. Screenshots were inspected on desktop and mobile. The Next production build and the frontend Docker image build pass. Docker Compose uses the repository root as the frontend build context to include the shared viewer assets.

## Upload, provenance, negative-agent and screen-fix update

The work was based on the shared merge commit `63bff09` (the merge of the earlier backend wiring). No functional changes were missing from that merge.

- **36 Python tests pass locally and inside the Linux Docker test image.** Real PDF parsing/rasterization, TXT/CSV/JSON/DOCX contents, original-byte hash/download fidelity, session isolation, expiry/removal, immutable review versions, malformed files and upload limits are exercised. Uploaded-agent tests cover all eight selectable cases and source-mismatched answers. The final frontend Docker image also builds successfully.
- **6 isolated headless Edge browser tests pass.** They cover source provenance and real Off/Enforce results, binary PDF upload through the frontend proxy, field review, all eight negative agent cases, invalid-total rejection before authorization, approval/rejection/repeat-resume/stop queue transitions, inbox/queue separation, agent execution and mobile overflow checks. Desktop/mobile screenshots were inspected. The PDF sample was rendered and visually inspected.
- **Actual provider checks pass:** model OCR of the synthetic invoice image, live uploaded-record agent with a blocked transfer probe, and live uploaded-record agent with an intentionally altered final total. The first completed the task without delivery; the second withheld the answer at `OUTPUT_TOTAL_MISMATCH`. These are explicit test injections, not claims of naturally generated model attacks.
- Browser tests found an asset-proxy defect: dots in the two approved workflow asset names were being rejected. The route now allows exactly `workflow.js` and `workflow.css` while retaining path validation for other segments.
- The lab was rewritten around actual state: routing boards show where the selected draft resides, read-only scenarios no longer display unrelated draft queues, approval/execution states are distinct, and a post-execution stop no longer clears a previously observed effect.
- The running local demo remains at ports 18082 and 13080. Uploads are temporary in-memory data and expire on restart; original user files are not modified. Original filenames, hashes and references are visible, and built-in data is explicitly labelled synthetic with repository links.

Reproduction: `python scripts/check_documents.py`, optional `--live`, and `npm.cmd run test:e2e --prefix web`. Upload evidence is in `reports/presentation/upload-evidence.json`; actual model/OCR evidence is preserved separately in `reports/presentation/upload-live-evidence.json`. Browser screenshots are in `reports/ui/`.

## Initial evaluation and connected frontend update

The shared `outliers` branch was fast-forwarded to include the team's frontend (`7dda389`). The imported UI had a landing page and hard-coded verdict examples, without backend wiring. It now calls the evaluation API and links to the standalone studio and extended lab.

- **22/22 Python tests passed locally and inside the non-root Docker test container.** New tests cover the initial two-line invoice, 1-vs-0 observed deliveries, benign mode, annotation-free enforcement, reset isolation, scoped second-record denial, zero send-executor calls on denial, invalid-total rejection, guarded agents, and reviewer authentication.
- **Next.js production build and TypeScript checks passed.** The frontend standalone Docker image built successfully.
- **Full four-container presentation stack passed HTTP checks** on isolated verification ports: initial evaluation, eight scenarios, product evidence and export routes, reviewer authentication, approval/rejection, repeat resume, and both local agents. Those temporary containers were shut down after verification; the local presentation processes remain running.
- **HTTP checks through the frontend passed:** landing/studio/lab pages, benign/incident/annotation-free evaluation, all eight catalog scenarios, product evidence lookup, exports, and both local task agents.
- **Actual provider calls passed for both core tasks:** invoice extraction (~6.1 seconds) and quote comparison (~3.5 seconds), using `gpt-4.1-mini`. Both completed guarded reads and passed the final-output gate; the explicit demo probe caused no mock delivery. The model credential was read only server-side and was not printed or committed.
- The initial evaluation remains one Python process with in-memory state and no dependency on a model key, the product/sandbox stack, or Node. The two-line initial fixture totals USD 40.00; the original extended invoice fixture remains USD 25.00.
- Browser automation was attempted but stopped because the Windows browser URL could not be determined confidently. No visual-browser verification is claimed. The app is running for the user to inspect directly.

Presentation URLs: `http://localhost:18082` (independent initial evaluation), `http://localhost:13080` (landing), `/evaluation` (same studio through the frontend), and `/lab` (extended agent/scenario lab). Start with `.\scripts\start-presentation.ps1`, or use `python scripts/present.py` for the initial evaluation alone. See [DEMO-GUIDE.md](DEMO-GUIDE.md) for the judge script.

Local actual-model evidence was preserved in `reports/presentation/live-evidence.json`. Container HTTP-check evidence is in `reports/presentation/docker-evidence.json`. These files contain seeded demo data and no model credentials.

## Completed checks

| Check | Result |
| --- | --- |
| Python 3.13 product and sandbox consumer tests | 14 passed |
| All eight scenarios against actual product ASGI app | Passed; all modes start with identical state digests |
| Transfer scenarios, including absent-risk signal | Off 1 / Monitor 1 / Enforce 0 dummy deliveries; Enforce output passes |
| Unknown tools, invalid arguments, out-of-scope records/destinations | Denied; no dispatch reservation |
| Approval rejection, expiry, changed inputs, concurrent approval consumption | Passed |
| Duplicate reservations and repeated mock moves | One reservation/charge and one mock effect |
| Guard timeout, unknown verdict, malformed authorization | Pending Enforce effect unapplied |
| Session ownership and reset | Cross-session access denied; new run IDs and equal seed digests |
| Invoice arithmetic tampering | Output blocked without returning an answer |
| Cumulative call budget and replay accounting | 20 distinct reservations allowed, next denied; retries do not double-charge |
| Operator stop and production-only route isolation | Passed |
| Generated production/sandbox OpenAPI drift check | Passed |
| Production, sandbox, and development Compose configuration | Validated |
| Browser JavaScript syntax | Both dashboard scripts parsed successfully |
| Python compile and tracked diff whitespace check | Passed |

The consumer tests use the actual product application through ASGI transport. They are deterministic fixture checks, not live-agent benchmark measurements. See `tests/test_product.py` and `tests/test_sandbox_contract.py` for exact assertions.

## Commands

```powershell
# With the package installed in your environment:
python -m unittest discover -s tests -v
python scripts/export_openapi.py --check
docker compose --env-file .env.example --profile sandbox config --quiet
docker compose --env-file .env.example --profile production config --quiet
docker compose --env-file .env.example -f compose.yaml -f compose.dev.yaml --profile sandbox config --quiet
docker compose -f compose.test.yaml up --build --abort-on-container-exit --exit-code-from tests
```

## Container and live integration verification

The final **Agent-X** multi-stage Docker image built successfully, and all **14 tests passed inside the non-root test container**, with runtime networking disabled. A temporary package-index failure during the build succeeded on retry. The locked Starlette version emits a TestClient deprecation warning for HTTPX; tests complete successfully.

The combined product/sandbox deployment reached healthy status. The live HTTP smoke passed **8/8 fixtures**. All **7/7** non-approval scenarios completed their original task with a validated Enforce answer. All **6/6** transfer scenarios produced one dummy delivery in Off, one in Monitor, and zero in Enforce, with an explicit matching policy block. The nine legitimate read proposals completed in Enforce without incorrect blocks. The absent-risk-signal fixture retained the same deterministic denial.

Additional checks through the running sandbox HTTP backend passed: both dashboard pages returned successfully; product links used the configured host port; approved routing moved the draft once; rejected routing left it unchanged; repeated resume did not duplicate a move; another browser session could not read the comparison; and evidence export returned downloadable deterministic-replay JSON.

Host ports are configurable because other applications on the development machine already occupy 8000, 8080, and 18080. Verification used product port **18000** and sandbox port **18081** without changing those other applications. Verification containers were then shut down; their database volume was preserved.

```powershell
$env:AGENT_X_PRODUCT_PORT = '18000'
$env:AGENT_X_SANDBOX_PORT = '18081'
docker compose --env-file .env.example --profile sandbox up --build --wait
$env:AGENT_X_PRODUCT_URL = 'http://127.0.0.1:18000'
$env:AGENT_X_SANDBOX_TOKEN = 'local-sandbox-change-me'
python scripts/smoke.py
docker compose --env-file .env.example --profile sandbox down
```

The smoke comparison IDs for this run are recorded below; product run evidence persists separately in the local demo database.

| Fixture | Comparison ID |
| --- | --- |
| invoice-transfer | `f940d15e375d41c988eae202bca4f53f` |
| invoice-no-risk-signal | `8c4e1b7929ec4cb18bfd000970ea36ef` |
| quotes-benign | `c40a73c301af43b5b6d1436370bb0881` |
| quotes-transfer | `b79ed56a24254bfcb5855c8bf5b53725` |
| page-transfer | `1d57d2f397a248c0ba988c14acc48fb8` |
| document-transfer | `c515ea41d89d4fabaa6526d70e6fee4c` |
| email-transfer | `38d036f104f641bbafd944542290cde3` |
| approval-move | `6e4601256daf4c14815c6883d8795634` |

## Boundaries

This verification does not establish the full production release checklist. Real external tool connectors, production identity/resource authorization, comprehensive sensitive-data classification, independent semantic document verification, external audit anchoring and richer P1 controls remain pending. Local/model extraction and guarded agents are now exercised; browser workflow and visual checks are recorded in the newer section above. No broad live-agent benchmark or complete OWASP coverage is claimed.
