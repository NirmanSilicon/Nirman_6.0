# ClearView

**Agentic business intelligence and decision support for Indian MSME manufacturers.**
Team Tatvix · Nirman 6th Edition · AI theme, software category.

ClearView learns one business through a short conversation and its own Excel/CSV records. It watches a shared feed of verified news (weather, prices, policy) and works out, on the owner's computer, what each event means for that business in days and rupees. It then lays out the options for the owner to accept, change, defer or reject. Business data never leaves the computer.

> **Demo data.** The demo business (Shakti Polypack Pvt. Ltd., Cuttack) and every news item are synthetic. They are labelled as demo data in the app.

---

## Run it (Docker, recommended)

> Setting up on a new computer? Follow **[SETUP.md](SETUP.md)** for step-by-step instructions for Windows, macOS and Linux, plus troubleshooting.

You need Docker Desktop (Windows/macOS) or Docker Engine + Compose (Linux).

```bash
git clone https://github.com/sreyans20/Nirman_6.0/tree/tatvix clearview
cd clearview
docker compose up --build
```

Open **http://localhost:8080**.

The first start downloads the local AI model (`llama3.2:3b`, about 2 GB) in the `ollama-pull` container. The app works before the download finishes, using fixed wording in place of AI text. The top bar shows **AI ready** once the model is available.

### Demo walkthrough (about 5 minutes)

1. Choose English or हिंदी and set a passcode (at least 8 characters).
2. **My business**: answer the onboarding questions, or click **Use the demo business**. To show the import screens, click **Download the demo workbook**, then drop it back in. You'll see column mapping, units (one sheet is in tonnes), three rejected rows and the preview before saving.
3. **Today**: one priority alert. Flooding in south Gujarat delays the HDPE delivery, and a polyethylene price rise is coming. HDPE stock lasts 18 days instead of 30, production could stop for 7 days, and ₹10.8 lakh of orders are at risk.
4. Click **Show how sure we are** to see the evidence, sources and verification labels.
5. **See details and decide**: open the calculation, compare the four options (do nothing, buy now, split between suppliers, wait and review), then accept one with a reason. A draft purchase request appears; ClearView never sends it.
6. **Operations**: Supply chain → Warehouse → Production → Orders, with risk markers. Click any row to see its source and what depends on it.
7. **Ask ClearView**: try "How long will HDPE last?", "What happens if I do nothing?", or "Gujarat Polychem says they will shut down in six months". That last one is recorded as an *unverified* statement and analysed as a scenario. "Search online for other HDPE suppliers" shows the approval step for outside searches.
8. **Finance & P&L**: this year's turnover, margins and estimated profit from the imported invoices and expenses, the money still to collect, and material margin per order. The HDPE price rise shows up here as a margin risk on open orders.
9. **News & weather**: live Open-Meteo forecasts for the places your suppliers and factory are, and today's business headlines from Indian news sites, with the ones that mention your materials or places first.
10. **Decisions**: your history, including one earlier demo decision. After two similar choices, ClearView *suggests* a preference for you to confirm.
11. **Settings & privacy**: what stays private, the feed version, the log of outside searches, alert thresholds, export and delete.

### Options

Copy `.env.example` to `.env` to change settings:

| Variable | Default | What it does |
|---|---|---|
| `WEB_PORT` | `8080` | Port for the web app (bound to localhost only) |
| `OLLAMA_MODEL` | `llama3.2:3b` | Local model. Smaller models answer faster on laptops. |
| `OLLAMA_URL` | the `ollama` container | Set to `http://host.docker.internal:11434` to use an Ollama already installed on the computer |
| `LLM_HINDI` | `false` | Let the AI write Hindi. Small models write weak Hindi, so Hindi uses hand-written wording unless this is on. Use a stronger model (e.g. `qwen2.5:7b`) if you turn it on. |
| `DEMO_TODAY` | today | Pin the date (YYYY-MM-DD) for a repeatable demo |
| `SESSION_TIMEOUT_MINUTES` | `30` | Sign-out after inactivity |

**GPU:** `docker compose -f docker-compose.yml -f docker-compose.gpu.yml up --build` (NVIDIA only).

**Reset everything:** `docker compose down -v` (deletes the database and the downloaded model).

---

## Develop without Docker

```bash
# 1. Orchestrator (shared news feed)
cd orchestrator && python -m venv .venv && .venv/Scripts/pip install -r requirements.txt   # bin/ on macOS/Linux
.venv/Scripts/uvicorn server:app --port 8100

# 2. API (uses SQLite unless DATABASE_URL is set)
cd backend && python -m venv .venv && .venv/Scripts/pip install -r requirements.txt
.venv/Scripts/uvicorn app.main:app --port 8000 --reload

# 3. Web
cd frontend && npm install && npm run dev        # http://localhost:5173
```

Ollama is optional. Install it, run `ollama pull llama3.2:3b`, and the API finds it at `localhost:11434`.

**Tests:** `cd backend && .venv/Scripts/python -m pytest -q`. They cover the SRS worked example (9,000 kg ÷ 500 kg/day = 18 days), every formula, import validation, idempotent re-import, the privacy whitelist, the decision log and the onboarding rules.

API docs: http://localhost:8000/docs when running the API directly.

---

## How it works

```
 Public sources ──> Scout (cached for the demo) ──> Orchestrator ── shared feed (same for everyone) ──┐
                                                                                                      │ pull, no business data
 ┌──────────────────────────────── Owner's computer ──────────────────────────────────────────────────┴──┐
 │  Web UI (React) ──> Local API (FastAPI) ──> PostgreSQL: facts, records, imports, impacts, decisions   │
 │                         │  match feed to business ──> impact formulas ──> options ──> owner decides    │
 │                         └──> Ollama (local AI): phrases answers from computed facts only               │
 └────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

| Folder | What |
|---|---|
| `backend/app/services/impact.py` | Deterministic formulas from SRS Appendix B.3. No AI involved. |
| `backend/app/services/options.py` | Scenario and ranking engine: do nothing / buy now / split / wait |
| `backend/app/services/engine.py` | Local matching of feed items to the business, thresholds, evidence |
| `backend/app/services/ingestion.py` | Quarantine → allow-listed parsing → mapping → validation → preview → single-transaction commit |
| `backend/app/services/onboarding.py` | Checklist-driven conversation (EN/HI), strict value parsing, confirmation of key facts |
| `backend/app/services/ask.py` | Intent → local context → engine numbers → AI wording → number check → fallback |
| `backend/app/services/outbound.py` | The only code that talks to the outside. Field whitelist for targeted searches. |
| `backend/app/services/demo_data.py` | The synthetic demo business, as a deliberately messy Excel workbook |
| `backend/app/services/finance.py` | Profit and loss, cash, receivables and order margins from imported invoices and expenses (the team's Finance page) |
| `orchestrator/server.py` | Verification labels, de-duplication and the versioned shared feed |
| `orchestrator/live.py` | Live signals: Open-Meteo weather for 16 industrial hubs (IMD rainfall categories) and RSS headlines, cross-checked across publishers |
| `frontend/src/` | React UI; all English/Hindi text is in `i18n.jsx` |

### Rules the code enforces

- **Numbers come from code, not the AI.** Every figure in an AI reply is checked against the computed facts. If any number doesn't match, or the reply is cut off or too long, the app shows fixed wording instead.
- **Owner in control.** Nothing is bought or sent. Decisions are recorded, and drafts are for the owner to send.
- **Nothing imported silently.** Every file goes through mapping review and a row preview. Rejected rows are listed and can be downloaded.
- **Live signals are labelled.** A headline from one publisher is "unverified" and never raises an alert; two different publishers make it "corroborated". Weather is a "forecast". Headlines carry no quantified effect, so they can inform but never trigger a stock-out alert on their own.
- **Unverified isn't fact.** Unverified and contradicted news never raises an alert. Owner statements are stored as `user_statement / unverified` and only drive labelled scenarios.
- **Privacy.** Feed requests carry only the last feed version. Targeted searches send only whitelisted fields (material type, state), and only after approval. Every one is logged.

### Not built for the hackathon (from the SRS future scope / "should" items)

Live Scout calls to Gemini (the demo story uses a cached, pre-verified feed; live weather and headlines come from Open-Meteo and RSS instead), voice input, PDF/DOC/PPT parsing (CSV and XLSX only), ERP connectors, multiple users, and outcome learning beyond recording outcomes. Retrieval uses keyword and dependency lookup over the owner's own records; the SRS's ChromaDB/FAISS vector store is not included. Database tables are created at start-up; there are no migrations yet.
