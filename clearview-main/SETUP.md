# ClearView: Setup and Run Guide

How to download ClearView from GitHub and run it on another computer.

## Overview

One command, `docker compose up --build -d`, runs all of ClearView on a laptop. When it finishes, open **http://localhost:8080** in a browser. You only need to install Git and Docker. Python, Node, PostgreSQL and the AI model all run inside containers.

The first start takes 10 to 20 minutes because Docker downloads about 6 GB: the base images plus a 2 GB AI model. Later starts take under a minute.

| Container | What it does | Reachable from |
| --- | --- | --- |
| `web` | The ClearView screens (React app served by nginx) and the gateway to the API | Your browser at localhost:8080 |
| `api` | Business logic: onboarding, imports, calculations, options, decisions, chat | Inside Docker only |
| `db` | PostgreSQL database holding all business data | Inside Docker only |
| `orchestrator` | Serves the shared news feed (cached, synthetic demo feed) | Inside Docker only |
| `ollama` | The local AI that writes plain-language answers | Inside Docker only |
| `ollama-pull` | Downloads the AI model once, then stops | Runs once |

Only port 8080 is opened, and only to the same computer, so other people on the network cannot reach it.

## Before you start

You need a 64-bit computer with at least 8 GB RAM, 15 GB of free disk space, and an internet connection for the first start.

| Item | Minimum | Recommended |
| --- | --- | --- |
| RAM | 8 GB | 16 GB (the AI uses about 3 GB while answering) |
| Free disk | 15 GB | 20 GB |
| CPU | 4 cores | 8 cores, or an NVIDIA GPU for faster AI answers |
| Operating system | Windows 10 22H2 / 11, macOS 13+, or Linux | Same |
| Free port | 8080 | Any port you choose (see Step 2) |

### Windows 10 / 11

Open **PowerShell as Administrator** and run these one by one. Restart the computer when asked.

1. Turn on WSL2 (Docker needs it): `wsl --install`
2. Install Git: `winget install -e --id Git.Git`
3. Install Docker Desktop: `winget install -e --id Docker.DockerDesktop`
4. Restart the computer.
5. Open **Docker Desktop** from the Start menu, accept its terms, skip the sign-in, and wait until the bottom-left corner says **Engine running**.
6. Open a **new** terminal and check both tools: `git --version` and `docker compose version`

If `winget` is missing, download the installers from https://git-scm.com and https://www.docker.com/products/docker-desktop instead.

### macOS (Intel or Apple silicon)

1. Install Git: run `xcode-select --install` in Terminal, or `brew install git` if you use Homebrew.
2. Install Docker Desktop from https://www.docker.com/products/docker-desktop (pick Apple chip or Intel chip).
3. Open Docker Desktop and wait for **Engine running**.
4. In Docker Desktop, go to **Settings → Resources** and give Docker at least **6 GB memory**.
5. Check: `git --version` and `docker compose version`

### Linux (Ubuntu/Debian)

1. Install Git: `sudo apt update && sudo apt install -y git`
2. Install Docker Engine and the Compose plugin by following https://docs.docker.com/engine/install for your distribution.
3. Let your user run Docker without sudo: `sudo usermod -aG docker $USER`, then log out and back in.
4. Check: `git --version` and `docker compose version`

The check passes when `docker compose version` prints a version, for example `Docker Compose version v2.x`. If it says the command is not found, see [Troubleshooting](#troubleshooting).

## Step 1: Get the code from GitHub

Clone the repository into a folder whose path has no spaces, then move into it.

```bash
git clone https://github.com/<team-account>/clearview.git
cd clearview
```

Replace `<team-account>` with the GitHub account that hosts the repo. If the repo is private, GitHub asks you to sign in. Use the browser sign-in or a personal access token, not your password.

No Git? On the repo page, choose **Code → Download ZIP**, extract it, and open a terminal in the extracted `clearview` folder.

Check you are in the right place: listing the folder (`dir` on Windows, `ls` elsewhere) shows `docker-compose.yml`, `backend`, `frontend` and `orchestrator`.

## Step 2: Optional settings

You can skip this step; the defaults work. To change a setting, copy the example file and edit the copy.

```bash
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

| Setting | Default | Change it when |
| --- | --- | --- |
| `WEB_PORT` | `8080` | Port 8080 is already used on your computer |
| `OLLAMA_MODEL` | `llama3.2:3b` | You want a different local AI model |
| `OLLAMA_URL` | the `ollama` container | You already run Ollama on the computer (see [Faster AI](#faster-ai-a-gpu-or-an-ollama-already-on-the-computer)) |
| `LLM_HINDI` | `false` | You want the AI to write Hindi. Pair it with a stronger model such as `qwen2.5:7b`. |
| `LIVE_SIGNALS` | `true` | Set `false` for an offline demo (no live weather or headlines) |
| `DEMO_TODAY` | today's date | You want fixed demo dates, e.g. `2026-12-01` for rehearsals |
| `SESSION_TIMEOUT_MINUTES` | `30` | You want a longer or shorter auto sign-out |
| `POSTGRES_PASSWORD` | `clearview-local` | Set it before the first start; changing it later needs a reset |

The `.env` file stays on your computer, because Git ignores it.

## Step 3: Start ClearView

Make sure Docker Desktop shows **Engine running**, then run this from the `clearview` folder:

```bash
docker compose up --build -d
```

`--build` builds the ClearView containers from the code. `-d` runs them in the background, so you get the terminal back. The first run prints download and build lines for 10 to 20 minutes.

### Check that it is ready

1. See all containers: `docker compose ps`. `db`, `orchestrator`, `ollama`, `api` and `web` should say **running**, and `db` also says **healthy**. `ollama-pull` runs until the model is downloaded and then shows **exited (0)**, which is correct.
2. Watch the model download: `docker compose logs -f ollama-pull`. It is done when the last line says **success**. Press Ctrl+C to stop watching; the containers keep running.
3. Check the API: open http://localhost:8080/api/health. It should show `{"ok":true}`.
4. Open **http://localhost:8080**.

You can use the app before the model finishes downloading. Until then, the top bar shows **AI model not downloaded** and answers use fixed wording built from your records. It switches to **AI ready** on its own once the download completes.

## Step 4: First use and demo walkthrough

Each computer starts with an empty workspace, and you create the passcode the first time you open the app. Every name, figure and news item in the demo is synthetic.

1. **Welcome screen:** pick English or हिंदी and set a passcode of 8 or more characters. Write it down: the only way to reset it is to wipe the data (see [Day-to-day use](#day-to-day-use)).
2. **My business:** answer the onboarding questions, or click **Use the demo business** to load the synthetic Shakti Polypack company in a few seconds.
3. To show the import screens instead, click **Download the demo workbook**, then drag the file back into the drop area. Walk through column mapping, the units choice (the *Incoming POs* sheet is in tonnes), the three rejected rows and the preview, then click **Save**.
4. **Today:** one priority alert. HDPE stock lasts 18 days instead of 30, production could stop for 7 days, and ₹10.8 lakh of orders are at risk. Click **Show how sure we are** for the sources and labels.
5. **See details and decide:** open **See the calculation**, compare the four options, and accept one with a reason. A draft purchase request appears; ClearView never sends anything.
6. **Operations:** click the four stages, then any row, to see its source file and what depends on it.
7. **Ask ClearView:** try *How long will HDPE last?*, *What happens if I do nothing?* and *Gujarat Polychem says they will shut down in six months*.
8. **Finance & P&L:** turnover, margins and estimated profit from the demo invoices and expenses. **Reset Demo Data** restores the demo ledgers.
9. **News & weather:** live weather where the suppliers and factory are, and today's headlines. This page needs internet; if a source is down it says so.
10. **Decisions** and **Settings & privacy:** decision history, the suggested preference, the feed status and the privacy explanation.

To run the demo again from a clean start, use **Settings & privacy → Delete workspace** (type `DELETE`), then set a new passcode.

## Faster AI: a GPU or an Ollama already on the computer

On CPU inside Docker, AI answers take about 6 to 12 seconds. Use one of these options to make them faster. Only the AI changes; everything else runs the same.

### Option A: NVIDIA GPU (Windows with WSL2, or Linux)

You need a current NVIDIA driver, and on Linux the NVIDIA Container Toolkit as well. Start with the GPU override file:

```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up --build -d
```

Use the same two `-f` flags on every later `up` command. If Docker says it cannot find a GPU device, use the plain command instead; the app still works on CPU.

### Option B: Ollama installed on the computer (best on Mac)

Docker on macOS cannot use the Apple GPU, but Ollama installed directly on the Mac can.

1. Install Ollama from https://ollama.com and run `ollama pull llama3.2:3b`.
2. In your `.env` file, set `OLLAMA_URL=http://host.docker.internal:11434`.
3. Start only the containers ClearView needs, skipping the bundled AI: `docker compose up --build -d db orchestrator api web`

On Linux, Ollama only accepts connections from the computer itself by default. Start it with `OLLAMA_HOST=0.0.0.0` so the containers can reach it.

To check either option: the top bar in ClearView shows **AI ready**, and **Settings & privacy → AI on this computer** shows the model name.

## Day-to-day use

Run these from the `clearview` folder. Your business data lives in Docker volumes, so it survives stops, restarts and computer reboots until you wipe it on purpose.

| To do this | Run | Data kept? |
| --- | --- | --- |
| Stop ClearView | `docker compose stop` | Yes |
| Start it again | `docker compose start` | Yes |
| Stop and remove the containers | `docker compose down` | Yes |
| Get the latest code from GitHub | `git pull` then `docker compose up --build -d` | Yes |
| See what is running | `docker compose ps` | Yes |
| Read the API logs | `docker compose logs -f api` | Yes |
| Wipe business data only (keeps the 2 GB model) | `docker compose down` then `docker volume rm clearview_pgdata clearview_quarantine` | No |
| Wipe everything, including the model | `docker compose down -v` | No |

Forgot the passcode? Wipe the business data (second-last row) and set a new one. The demo business can be reloaded in seconds.

## Developer mode: running without Docker

Use this only to change the code with instant reload. It needs Python 3.12 and Node.js 20 or newer, and it uses a SQLite file instead of PostgreSQL. Open three terminals in the `clearview` folder.

**Terminal 1: news feed (orchestrator)**

```bash
cd orchestrator
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt     # macOS/Linux: .venv/bin/pip
.venv/Scripts/uvicorn server:app --port 8100
```

**Terminal 2: API**

```bash
cd backend
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt
.venv/Scripts/uvicorn app.main:app --port 8000 --reload
```

**Terminal 3: web app**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. For AI answers, install Ollama and run `ollama pull llama3.2:3b`; the API finds it at localhost:11434. The API documentation is at http://localhost:8000/docs.

### Run the tests

```bash
cd backend
.venv/Scripts/python -m pytest -q
```

All 23 tests should pass. They cover the calculation formulas, including the SRS example (9,000 kg ÷ 500 kg/day = 18 days), file import checks, the privacy rules, decisions and onboarding. The tests don't need Docker, PostgreSQL or Ollama.

## Troubleshooting

| What you see | Likely cause | Fix |
| --- | --- | --- |
| `docker: command not found` or `'docker' is not recognized` | Docker Desktop not running, or the terminal was opened before the install | Start Docker Desktop, wait for **Engine running**, open a new terminal |
| `Cannot connect to the Docker daemon` | Docker engine stopped | Start Docker Desktop (Linux: `sudo systemctl start docker`) |
| Docker Desktop says WSL2 is missing or needs an update | WSL2 not installed on Windows | Admin PowerShell: `wsl --install`, then `wsl --update`, then restart |
| `port is already allocated` on 8080 | Another program uses port 8080 | Set `WEB_PORT=8090` in `.env`, rerun `docker compose up -d`, open localhost:8090 |
| Browser shows **502 Bad Gateway** right after starting | API still waiting for the database | Wait 30 seconds and reload; check `docker compose logs api` |
| Top bar says **AI model not downloaded** for a long time | Model download slow or interrupted | `docker compose logs ollama-pull`; restart it with `docker compose up -d ollama-pull` |
| Top bar says **AI offline** | `ollama` container stopped, or `OLLAMA_URL` points to nothing | `docker compose up -d ollama`; check `OLLAMA_URL` in `.env` |
| AI answers are very slow or the computer freezes | Too little memory for the model | Close other apps, give Docker more memory, or use a GPU (see [Faster AI](#faster-ai-a-gpu-or-an-ollama-already-on-the-computer)) |
| Downloads fail with timeouts or TLS errors | Office or college network blocks Docker Hub | Use another network (a phone hotspot works) for the first start |
| `git clone` asks for a password and fails | Private repo; GitHub does not accept account passwords here | Sign in through the browser prompt, or use a personal access token |
| Wrong passcode, locked out | Passcode forgotten | Wipe business data (see [Day-to-day use](#day-to-day-use)) and set a new passcode |
| **News & weather** says sources are not reachable | No internet, or a news site is down | Check the connection; the rest of ClearView works offline. Set `LIVE_SIGNALS=false` for an offline demo |
| Demo dates look a day off | Computer clock or time zone is wrong | Fix the system clock, or set `DEMO_TODAY` in `.env` |

Still stuck? Run `docker compose ps` and `docker compose logs --tail 50 api`, and send both outputs to the team.

## Quick reference

| What | Value |
| --- | --- |
| Open the app | http://localhost:8080 |
| Health check | http://localhost:8080/api/health |
| First start / after `git pull` | `docker compose up --build -d` |
| Stop / start | `docker compose stop` / `docker compose start` |
| Status and logs | `docker compose ps` / `docker compose logs -f api` |
| Wipe everything | `docker compose down -v` |
| Default AI model | `llama3.2:3b` (about 2 GB) |
| Passcode | Set by you on first open; 8 or more characters |
| Developer web app | http://localhost:5173 (API docs at http://localhost:8000/docs) |
