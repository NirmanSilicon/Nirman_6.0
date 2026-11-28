# Agent-X playground frontend

A Next.js / React frontend for the existing app in `agentx/`. The visual reference is `../DESIGN (2).md` (Steep: serif headings, white/mist surfaces, restrained peach, pill controls). This pass covers the playground; the immersive landing page is a later phase.

The refined layout uses locally hosted Source Serif 4 and Inter, paired document and injection editors, a separate mist-gray vault with clear scope and folder divisions, and readable Off/On result panels. Uploads and webpage input share the same workspace. Controls stack on small screens, and motion respects the reduced-motion preference.

The Python backend, policy, simulator, extraction, vault, and legacy HTML pages are unchanged. The new UI calls the same playground endpoints through a server-side proxy. Sandbox and Audit navigation forwards to the existing pages.

## Run

Start the backend from `agentx/`:

```powershell
python run_local.py --profile sandbox --port 8010
```

Then, from `agentx/frontend/`:

```powershell
npm ci --cache .cache/npm
npm run build
npm start
```

Open **http://localhost:18084/** for the landing page. The workspace includes /playground, /web-scraper, /sandbox and /dashboard on the same port. `npm run dev` uses the same port for development. Set `AGENT_X_BACKEND_URL` in the frontend server environment to use another backend address; it defaults to `http://127.0.0.1:8010`. Provider keys remain on the existing Python server.

## Preserved workflows

- Six editable attack templates, including split fragments.
- PDF/image/CSV/HTML/text uploads with the backend's 10 MB limit.
- Built-in PDF downloads and real extraction.
- Webpage scraping, scrape-and-compare, and original-page links.
- Model selection and backend fallback reporting.
- Off/On comparison, selected-mode runs, reset, and vault previews.
- Restricted data from actual backend reads, blocked actions, permitted invoice output, execution traces and evidence export.

The built-in model is a simulator and is labelled accordingly. All new project files, screenshots, package cache, and test reports remain under `agentx/`.
