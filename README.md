# FarmSaathi

> **Your Farm, Your Future, Your Saathi.**  
> *Smart Farming Starts with FarmSaathi.*

FarmSaathi is a zero-cost (₹0), lightweight, multilingual, offline-ready agricultural web application built for Indian farmers — with a special focus on farmers in Odisha.

---

## Problem Statement

Millions of smallholder farmers across Odisha and India face three everyday challenges:
1. **Language barriers** — most digital tools are English-only and difficult to navigate on low-end smartphones.
2. **Connectivity & cost barriers** — slow rural internet connections and expensive subscription apps prevent consistent usage.
3. **Fragmented information** — weather forecasts are disconnected from the crops currently growing in a farmer's field.

---

## Solution Overview

FarmSaathi brings together hyperlocal weather, crop care guides, and a local agricultural knowledge assistant into a clean, clutter-free Progressive Web App (PWA) that runs at **₹0 cost** with **no paid APIs, no paid databases, and no exposed secrets**.

---

## Key Features

- **Landing Page & Instant Guest Demo Mode:** Explore immediately as **Ramesh Kumar** (Bhubaneswar, Khordha, Odisha — 3 Acres, growing Rice, Potato, and Ladyfinger) with zero registration or OTP barriers.
- **Simple, Clutter-Free Dashboard:**
  - Personalized greeting, location, date, and compact weather summary.
  - **Today's Farm Advice:** Rule-based agronomy engine combining current weather conditions with the farmer's selected crops and growth stages.
  - Quick overview of **My Crops** and three focused quick actions.
- **Hyperlocal Weather System:**
  - Live weather and 5-day forecast powered by the free [Open-Meteo API](https://open-meteo.com/) (no API key required).
  - Browser GPS location (with permission) plus manual Odisha district selection.
  - Transparent **Live / Cached / Demo Data** badges and automatic offline fallback.
- **Multilingual Support (Instant Switching):**
  - Full interface and chatbot support in **English**, **Hindi (हिंदी)**, and **Odia (ଓଡ଼ିଆ)** persisted via `localStorage`.
- **FarmSaathi AI (Local Knowledge Engine):**
  - Friendly, offline-capable agricultural assistant covering Rice, Potato, Ladyfinger, irrigation, fertilizers, pests/diseases, soil preparation, and weather precautions.
  - Modular engine design so external AI providers can be added later without changing the UI.
- **My Crops & Farming Tips:**
  - Detailed regional guidance for **Rice (Paddy)**, **Potato**, and **Ladyfinger (Okra)** plus concise tips on water management, soil health, organic farming, pest prevention, crop rotation, and sustainable agriculture.
- **Complete Light & Dark Mode:** High-contrast themes with zero initial load flash.
- **PWA & Offline Support:** Service Worker app shell caching + `localStorage` persistence.

---

## Technology Stack

- **Frontend:** React 18, React Router (`HashRouter` for GitHub Pages)
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Weather Data:** Open-Meteo Free Forecast API + Local Demo Fallback
- **Persistence:** Browser `localStorage` & `sessionStorage`
- **Offline Support:** Web App Manifest + Service Worker
- **Hosting & CI/CD:** GitHub Pages + GitHub Actions (`₹0`)

---

## Project Structure

```text
farmsaathi/
├── .github/
│   └── workflows/
│       └── deploy.yml          # Automated GitHub Pages deployment
├── public/
│   ├── icons/
│   │   └── icon.svg            # App & PWA vector icon
│   ├── manifest.json           # PWA manifest
│   └── service-worker.js       # Offline app shell caching
├── src/
│   ├── components/             # Reusable UI components (illustrations, toggles, badges)
│   ├── context/                # Theme, Language, and Farmer profile state
│   ├── data/                   # Crops, tips, Odisha locations, demo weather
│   ├── hooks/                  # Weather hook with GPS & fallback handling
│   ├── layouts/                # Responsive desktop/mobile navigation layout
│   ├── pages/                  # All 10 application pages
│   ├── services/               # Open-Meteo client, Today's Farm Advice, FarmSaathi AI
│   ├── translations/           # en.json, hi.json, or.json dictionaries
│   ├── utils/                  # Date and text formatters
│   ├── App.jsx                 # HashRouter routes
│   ├── index.css               # Tailwind & font setup
│   └── main.jsx                # Entry point & Service Worker registration
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## Screenshots

*(Add screenshots of the Landing Page, Dashboard in Light/Dark Mode, Odia/Hindi views, Weather Forecast, and FarmSaathi AI here before your hackathon submission.)*

---

## Installation & Local Development

### Prerequisites
- Node.js 18+ (recommended Node 20 LTS)
- npm 9+

### Setup & Run
```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/farmsaathi.git
cd farmsaathi

# 2. Install dependencies
npm install

# 3. Configure Google AI Studio (Gemini) API key for live AI replies (optional)
cp .env.example .env.local
# Edit .env.local and set GEMINI_API_KEY=<your Google AI Studio key>

# 4. Start local development server (includes /api/assistant backend)
npm run dev
```

#### Getting a Free Gemini API Key (Google AI Studio)
1. Visit [Google AI Studio](https://aistudio.google.com/apikey) and sign in with your Google account.
2. Click **Create API Key** and copy the key.
3. Paste it into `.env.local` (or `.env`, both gitignored) as `GEMINI_API_KEY=...`. Never prefix it with `VITE_` so it stays strictly on the server.
4. You can also run the standalone Express backend with `npm run server` (`http://localhost:8787`) and set `VITE_API_SERVER_URL=http://localhost:8787` in `.env.local`. If no key is set or the user is offline, FarmSaathi AI automatically falls back to its built-in offline knowledge base.

Open the URL printed by Vite (typically `http://localhost:5173`) in your browser.

---

## Build for Production

```bash
npm run build
```

This creates the static production bundle inside `dist/`. You can preview it locally with:

```bash
npm run preview
```

---

## GitHub Pages Deployment Instructions (₹0 Cost)

1. **Create a GitHub Repository:**
   - Sign in to GitHub and click **New repository** (e.g., `farmsaathi`).
   - Keep it **Public** (free GitHub Pages hosting).

2. **Push the Project to `main`:**
   ```bash
   git init
   git add .
   git commit -m "Initial FarmSaathi hackathon release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/farmsaathi.git
   git push -u origin main
   ```

3. **Enable GitHub Pages:**
   - Open your repository on GitHub and go to **Settings → Pages**.
   - Under **Build and deployment → Source**, select **GitHub Actions**.

4. **Automatic Deployment:**
   - Pushing to `main` automatically triggers `.github/workflows/deploy.yml`, which runs `npm ci`, `npm run build`, uploads `dist/`, and publishes your live site at:
     `https://<your-username>.github.io/farmsaathi/`

5. **Updating the Website Later:**
   - Make your edits locally, commit, and run `git push origin main`. GitHub Actions will rebuild and redeploy automatically.

---

## Hackathon Demo Mode Explanation

- Clicking **Continue as Guest** loads **Ramesh Kumar** (`Bhubaneswar, Khordha, Odisha`, `3 Acres`, `Rice, Potato, Ladyfinger`).
- When internet is available and Weather Mode is set to **Auto**, FarmSaathi fetches live forecasts from Open-Meteo and caches the latest response.
- When offline or when Demo Weather is selected, FarmSaathi uses realistic Odisha demonstration weather and clearly displays a **Demo Data** or **Cached Weather** badge so sample data is never presented as live data.

---

## Future Improvements

- Optional external generative AI integration behind a secure backend proxy.
- Optional Supabase cloud sync for multi-device farmer profiles.
- Mandi market price feeds and soil-test lab locator for Odisha blocks.
- Voice input/output (Web Speech API) for hands-free regional language queries.
