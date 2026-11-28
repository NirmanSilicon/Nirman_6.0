# OuroBoros v2 – responsive website (React + TypeScript + Vite)

Scan an old circuit board → parts → live-priced value (₹) → best route.
Pages: Home · Map · Impact · About, with a Scan button in the top nav. English / हिंदी.
Designed for laptops first (demo with the laptop webcam), and it still works on phones.

## Run it (Windows: use `npm.cmd` if PowerShell blocks `npm`)

    npm install
    npm run dev          # app on http://localhost:5173, account API on :8787

Laptop webcam demo: open http://localhost:5173 (localhost is allowed to use the camera), click **Scan**, allow the camera.
In the camera: `Space` takes the photo, `Esc` closes, the 3s/5s timer frees both hands to hold the board,
the mirror button flips the preview, and the switch button cycles through cameras (e.g. a USB webcam).

Production: `npm run build && npm start` → everything on http://localhost:8787
Type check: `npm run typecheck`

## What changed in v2 (design only – same features)
- Warm ink / burnt-orange / cream look taken from the Nirman 6.0 deck, orbit "LOOP" hero.
- Mobile-first shell: glass top bar, floating bottom tab bar with a raised Scan button and a sliding indicator.
- Motion: View Transitions between tabs (falls back to CSS), circular camera reveal from the Scan button,
  shutter flash, animated detection boxes, spring bottom sheets you can drag to dismiss, count-up prices,
  charts that draw in on scroll, scroll-reveal with stagger, haptics on Android. Respects "reduce motion".
- Whole frontend converted to TypeScript (`src/types.ts` holds the domain types). No new runtime libraries:
  animation is CSS + small hooks in `src/lib/motion.ts`.

## Structure
    src/
      App.tsx               shell, routing (#hash), scan flow
      state.tsx             app state, auth, points, market
      types.ts              shared types
      lib/motion.ts         view transitions, count-up, reveal, scroll-lock, haptics
      components/           TopBar, TabBar, Sheet, Home, MapPage, Impact, About,
                            CameraScreen, Analyzing, Result, Charts, …
      services/             analyze, pricing, market, places, api
      data/                 boards, gamify, places, reference, pipeline
    server/index.js         accounts API (unchanged)

## Accounts
`server/index.js` stores users (scrypt-hashed passwords) and each user's scans/points in `server/data/db.json`.
Without the server the app runs in guest mode (data on the device).

## Live data
- USD/INR: open.er-api.com. Gold/silver/palladium: gold-api.com (gold backup: xaus.com). Refreshed every 5 min.
- Chip prices: `src/data/boards.ts`. Maps: OpenStreetMap (Overpass + Nominatim) with CARTO tiles.

## Connect the real model
Set `VITE_API_URL` to your detection endpoint (POST multipart `image`). See `src/services/analyze.ts` for the JSON shape.
