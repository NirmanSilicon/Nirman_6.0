# Agent-X — Task-Scoped Execution Guard, Risk & Taint Engine, and Multi-Agent Telemetry

Agent-X mediates tool execution and final outputs for AI web scrapers and multi-agent pipelines using immutable Task Contracts compiled from trusted intent, deterministic pre-execution gates, information-flow taint quarantine, and hash-chained Guard Token telemetry.

---

## Architecture (Vertical Format)

```mermaid
flowchart TD
    U["1. Trusted User Prompt<br/>(Never mixed with untrusted documents)"] --> DC["2. Dynamic Contract Compiler<br/>Privileged LLM Planner or Offline Compiler<br/>(/v1/contracts/compile · AgentXGuard.from_prompt)"]
    DC --> TC["3. Immutable Task Contract + Manifest Pins<br/>allowed_tools · allowed_domains · path globs<br/>budgets (max_ops, max_bytes, max_repeats) · SHA-256 tool pins"]

    W["Untrusted Web / PDF / Image OCR / CSV Sources"] --> SC["4. Scout Ingestion & Multi-Signal Risk Engine<br/>(sentinel_product/risk.py · extractors.py)<br/>HTML comments · Hidden DOM · Alt/Data attrs · OCR · White-text PDF<br/>Unicode obfuscation · Linguistic hijacks · Hidden-to-visible ratio"]
    SC --> Q{"Tighten-Only Risk Quarantine<br/>(score >= 0.45 -> read_only_quarantine)<br/>& UNTRUSTED_WEB Taint Tags"}

    TC --> AN["5. Analyst / Agent Tool Call Proposal<br/>(Live LLM or Offline Driver · @guard.tool · SentinelMCPProxy)"]
    Q --> AN

    AN --> GATE["6. Deterministic Pre-Execution Guard Gate<br/>- SHA-256 manifest pin & canonical typed args<br/>- Operation / repeat / byte budgets<br/>- Path containment (Path.resolve root + traversal/symlink block)<br/>- URL / SSRF containment (scheme, userinfo, DNS/IP CIDR, post-redirect check)<br/>- Dual-Rule IFC: Tainted-write revoke & argument-taint hijack check<br/>- Optional Tighten-Only Intent Alignment Judge LLM"]

    GATE -->|BLOCK| BLK["Blocked Before Execution<br/>Zero Vault / Network / Side-Effect Impact"]
    GATE -->|ASK_HUMAN| APR["Single-Use Argument-Digest Human Approval"]
    GATE -->|ALLOW| EXEC["7. Scoped Tool Execution & Ingested Artifact"]

    EXEC --> OUT["8. Verifier Output Gate<br/>- Known secrets + Shannon entropy scanner<br/>- HTML script sanitization & sensitive pattern redaction<br/>- Integer-cents invoice/quote arithmetic verification<br/>- Visible-only span grounding check"]

    BLK --> LEDGER["9. Hash-Chained SQLite Audit Ledger & Guard Token<br/>(/v1/sessions/{token} · /dashboard)"]
    APR --> LEDGER
    OUT --> LEDGER
    OUT -->|Validated Result| RES["Delivered Trusted Output"]
```

---

## Core Modules

- **`sentinel_product/`**:
  - `risk.py`: Multi-signal injection scoring (`analyze_untrusted_text`), pattern + Shannon entropy secret scanner (`scan_secrets_and_entropy`), `Path.resolve` traversal/symlink containment (`is_path_in_scope`), DNS/IP/userinfo/scheme SSRF validation (`validate_url_scope`), argument taint checking (`check_argument_taint`), tighten-only LLM intent judge (`evaluate_intent_alignment`), and dynamic least-privilege prompt contract compiler (`compile_dynamic_contract_from_prompt`).
  - `policy.py`: `ProductEngine` — manifest SHA-256 pinning, immutable Task Contracts, automatic `read_only_quarantine` on high-risk ingestion, atomic execution reservations, single-use approvals, and `Decimal` integer-cents output validation.
  - `adapters.py`: Carrier ingestion adapters merging caller + deterministic multi-signal `risk_signal` and running entropy/pattern redaction.
  - `api.py`: FastAPI `/v1/*` routes (`/v1/runs`, `/v1/contracts/compile`, `/v1/risk/analyze`, `/v1/sessions/{guard_token}`, `/v1/dashboard/summary`).
- **`sentinel_agent/`**:
  - `multi_agent.py`: 3-agent scraper workflow (`agent-scout -> agent-analyst -> agent-verifier`) supporting both `small_model_sim` and live OpenAI-compatible models (`openai`, `groq`, `gemini`), enforcing auto-quarantine downgrade, path/SSRF checks, entropy scanning, and visible grounding.
  - `guard.py`, `mcp_proxy.py`, `live_agent.py`: `@sentinel_guarded` decorator, `SentinelMCPProxy`, and `LiveGuardedAgent`.
- **`sentinel_playground/`**: Attack Playground, real PDF/PNG-OCR/CSV/HTML extractors (`extractors.py`), SSRF-protected `/playground/api/scrape`, and controlled sandbox targets (`/sandbox-sites/*`, `/fake-vendor-site`, `/fake-blog-scrape`).
- **`packages/agentx/`**: Standalone PyPI-ready `agentx` SDK & CLI (`AgentXGuard.from_prompt`, `AgentXGuard.init`, `scan_html`, `scan_url`, `handoff`, `@guard.tool`, `finalize`).
- **`frontend/` & `ui/`**: Next.js web UI (`localhost:18084`) proxying to FastAPI (`localhost:8010`), including Playground, Web Scraper Lab (`/web-scraper`), Guard Token Tracker, and Audit Dashboard (`/dashboard`).

---

## Launch Commands

### 1. Backend API & UI (Port `8010`)
```powershell
python D:\Outliers\Nirman_6.0\agentx\app.py --profile sandbox --port 8010
```

### 2. Next.js Frontend Proxy (Port `18084`)
```powershell
Set-Location D:\Outliers\Nirman_6.0\agentx\frontend
$env:AGENT_X_BACKEND_URL = "http://127.0.0.1:8010"
npm.cmd start
```
- Home / Navigation: `http://127.0.0.1:18084/`
- Attack Playground: `http://127.0.0.1:18084/playground`
- Web Scraper & Token Tracker: `http://127.0.0.1:18084/web-scraper`
- Audit Dashboard: `http://127.0.0.1:18084/dashboard`
- Canonical OpenAPI spec: `http://127.0.0.1:8010/openapi.json`

### Production Enforce-Only Profile
```powershell
python D:\Outliers\Nirman_6.0\agentx\app.py --profile production --port 8010
```
Accepts `ENFORCE` mode only and disables sandbox-only routes (`/v1/runs/{run_id}/events`, `/v1/runs/{run_id}/authorize-mock`).

---

## Python SDK (`agentx`)

```bash
pip install -e ./packages/agentx
```

```python
from agentx import AgentXGuard, AgentXPolicyError

# Compile least-privilege contract from trusted prompt BEFORE scraping untrusted content
guard = AgentXGuard.from_prompt(
    "Scrape https://127.0.0.1:8010/sandbox-sites/catalog-alt and extract invoices/INV-2026-0042.json",
    collector_url="http://127.0.0.1:8010",
    enable_judge_llm=True,  # optional tighten-only LLM intent check when API keys are set
)
print("Guard Token:", guard.token)
```

---

## Tests

```powershell
pytest D:\Outliers\Nirman_6.0\agentx\tests -v
```
