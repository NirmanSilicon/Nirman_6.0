# HEATBRIDGE

**Your waste heat could be someone else's energy.**

HEATBRIDGE is an industrial waste-heat discovery and matching platform, built by **Team XerXes** for **Nirman 6.0 / HACKNATION**, Silicon University, Odisha.

It finds where industrial waste heat exists, matches it with nearby industries that need heat, checks whether the exchange is safe and worth building (engineering and money), and helps the two companies connect.

> **Demo data notice.** Every company, person, figure and review in this prototype is fictional, and every satellite layer is simulated. HEATBRIDGE is a software platform for discovery and analysis. It does not capture, transport or distribute heat.

![Overview](docs/screenshots/02-overview.png)

---

## Try it in 10 seconds

Open **`demo/heatbridge.html`** in any browser (Chrome, Edge, Firefox, Safari). It is one self-contained file, so you need no install, no server and no internet.

Click **Explore the Network**, or click **Judges: start the 3-minute guided demo** for a 17-step walkthrough.

| Demo account | Password | Role |
|---|---|---|
| arjun@ironvale.demo | demo1234 | Heat supplier (steel plant) |
| priya@sunriseagro.demo | demo1234 | Heat consumer (food processing) |
| rahul@graniteridge.demo | demo1234 | Supplier and consumer (cement) |
| kavya@analyst.demo | demo1234 | Industrial energy analyst |

---

## The problem

Indian industry vents a large share of its fuel energy as low and medium-grade heat: furnace exhaust, kiln gases, cooling water and condensate. A few kilometres away, other plants, hospitals and food processors burn coal, oil or gas to make exactly that heat. Three things keep them apart:

- **Nobody knows who has heat.** There is no register of waste-heat streams, and many plants never report them.
- **Nobody knows if a pair works.** Temperature, distance, timing, safety and cost all have to line up.
- **Nobody trusts the other side.** Fake registrations, unreliable supply and shutdowns kill deals.

## What HEATBRIDGE does

The app is organised into **five modules**:

| Module | Pages | What it answers |
|---|---|---|
| **1 · Discover** | Heat Sources, Heat Consumers, Industrial Network Map, Satellite Intelligence | Where is the heat, and who needs it? |
| **2 · Match & Plan** | Smart Matching, Engineering Feasibility, Shared Network, Infrastructure Feasibility, Heat Loss Predictor, Financial Calculator | Does this pair work technically and financially? |
| **3 · Operate** | Heat Availability · Live, Supply Continuity (shutdowns and risk), Maintenance Tracker | Will the heat keep coming? |
| **4 · Trust & Deals** | Registration Check, Messages, Reviews | Is the company real, and can we talk? |
| **5 · Reports** | Feasibility Reports, Sustainability Reports | Can I share the result as a PDF? |

### Highlights

- **Smart Matching Engine.** It first applies hard gates: distance, delivered temperature after exchanger and pipe losses, power coverage, schedule overlap, continuity, contaminants and safety. Pairs that pass get a 0–100 score with plain-language reasons. A **Heat Opportunity Radar** shows candidates by bearing and distance.
- **Engineering Feasibility.** Ordered gates run in this order: safety → supply → distance → heat loss at minimum load → temperature (with a heat-pump option) → pumping → legal and reliability → economics. It reports LCOH, payback, IRR, a six-part score and platform revenue per link. The engine is unit-tested against a worked reference case.
- **Shared Network.** When point-to-point pipes are too long, a shared loop with a minimum-spanning-tree trunk, storage and cold-return billing serves several buyers.
- **Heat Loss Predictor.** It models distance, insulation, buried vs overhead pipes and monsoon conditions, then gives arrival temperature, yearly cost of the loss and the cheapest fix.
- **Supply Continuity.** It covers 12 months of shutdown history, the chance of a stop in the next 30 days, back-up cost for each buyer, and a likelihood × impact risk score with a mitigation plan. Suppliers can alert connected buyers instantly.
- **Maintenance Tracker.** Exchanger and pipeline tasks have due dates, fouling estimates, and shutdown announcements linked to supply continuity.
- **Registration Check (anti-fake).** It runs GSTIN check-digit and state checks, PAN type, duplicate phone/GSTIN detection, webmail and location checks. It cross-checks claimed heat against the pollution-board consent (stack temperature and flow, fuel, boiler size), matches the uploaded pollution certificate field by field against the board register, and fingerprints it with SHA-256 to catch copies.
- **Satellite Intelligence (simulated).** Thermal-anomaly hotspots are leads for investigation, never treated as heat measurements.
- **Financial Calculator.** CAPEX, OPEX, ROI, payback, NPV, IRR and CO₂ savings, with conservative / base / optimistic scenarios.
- **Reports.** Preliminary feasibility and sustainability reports export to PDF.
- **Accessible UI.** Keyboard focus rings, large touch targets, screen-reader labels, keyboard-selectable map markers, and reduced-motion support.

![Smart Matching](docs/screenshots/04-matching.png)

---

## Build from source

Needs **Node 18 or newer**.

```bash
npm install
npm run build     # writes dist/index.html (single self-contained file)
npm test          # engineering engine tests, should print "ALL PASS"
npm run preview   # optional: serve dist/ locally
```

To refresh the judges' copy after a build: `cp dist/index.html demo/heatbridge.html`

## Tech stack

- **React 19 and TypeScript**, bundled with **esbuild** into one inline script
- **Tailwind CSS v4**, compiled through its Node API (`scripts/build.mjs`)
- **d3-scale and d3-shape** for the SVG charts and radars
- **pdf-lib** for PDF report export
- **localStorage** as a mock backend (`src/lib/store.tsx`, `src/lib/actions.ts`)
- Schematic SVG map of a fictional region (`src/components/NetworkMap.tsx`). Only the projection needs replacing to move to Leaflet or MapLibre.

## Project structure

```
.
├── demo/heatbridge.html        ← open this: the whole app in one file
├── docs/                       ← pitch deck (PPTX + PDF), deck explainer, screenshots
├── index.html                  ← HTML shell used by the build
├── scripts/build.mjs           ← esbuild + Tailwind → dist/index.html
├── tests/engineering.test.ts   ← engine tests (npm test)
└── src/
    ├── main.tsx                ← routing and page registry
    ├── styles.css              ← theme, button styles, accessibility
    ├── types.ts                ← data model
    ├── components/             ← layout and modules, UI kit, map, charts, guided tour
    ├── data/seed.ts            ← fictional demo region
    ├── lib/                    ← engines: matching, engineering, heat loss, continuity,
    │                              verification, maintenance, feasibility, reports …
    └── pages/                  ← one file per screen
```

| Engine | File |
|---|---|
| Matching gates and score | `src/lib/matching.ts` |
| Engineering gates, LCOH, IRR, shared network | `src/lib/engineering.ts`, `src/lib/engLink.ts` |
| Heat grade and heat pump | `src/lib/heatgrade.ts` |
| Pipeline routes and heat loss | `src/lib/infrastructure.ts`, `src/lib/heatloss.ts` |
| Shutdowns, reliability, continuity risk | `src/lib/shutdowns.ts`, `src/lib/reliability.ts`, `src/lib/continuity.ts` |
| Maintenance and fouling | `src/lib/maintenance.ts` |
| Fake-registration checks | `src/lib/verification.ts` |
| Money | `src/lib/feasibility.ts` |
| Reports and PDF | `src/lib/report.ts` |

## Ready to connect later

The code is laid out so each of these can be swapped in without restructuring: real authentication and a database (replace store actions with API calls), the GST portal / MCA21 / State Pollution Control Board and CPCB online monitoring for verification, satellite land-surface-temperature data (Landsat, ECOSTRESS) for hotspots, OpenStreetMap for routes, plant SCADA / IoT meters for live availability, and a messaging backend.

## Team XerXes

| Member | Branch | Area |
|---|---|---|
| Gourav Bhoi (lead) | `gourav` | App shell, design system, navigation, landing, auth, overview, guided tour |
| Jeevan Majhi | `jeevan` | Matching and engineering engines, shared network, financial calculator, tests |
| Kirtiswarupa Sahoo | `kirti` | Discover module: sources, consumers, map, satellite, live availability, routes and heat loss, demo data |
| Megha Mayuri Sahoo | `megha` | Operate and Trust: shutdowns, continuity, maintenance, registration check, messages, reviews, reports |
| Swatipragnya Biswal | — | Research, pitch deck and documentation (`docs/`) |

Everything is merged into the **`xerxes`** branch.
