# Frontend refinement verification

Design reference: `agentx/DESIGN (2).md`. Scope: the new `agentx/frontend/` Next.js / React interface. Original Python modules, backend behavior, and legacy UI files were preserved. The immersive landing page remains the next phase.

The interface preserves template editing, split fragments, file extraction, sample PDF download/loading, webpage scrape and compare, model selection, backend fallback notes, selected-mode runs, reset, scope previews, execution traces, and actual Off/On results. Data presentation uses React text rendering and structured tables rather than injected HTML. The vault has separate In-scope and Restricted sections, with Secrets, Finance and Customers groups, dividers, counts and independently expandable previews.

The second visual pass adds self-hosted Source Serif 4 and Inter, a two-column document editor on desktop, segmented source controls, a distinct mist-gray vault surface, a working sample-PDF shortcut, and a peach extracted-trigger panel below the editor. Result panels use large outcome headings, explicit blocked-request rows and formatted invoice data. Mobile navigation spacing and the scope dividers were refined after inspecting the renders.

## Checks performed

- Production Next.js build, including TypeScript validation: passed.
- Four focused browser workflows: template comparison and real observed results; PDF and actual Tesseract image OCR upload; scraping/split fragments/single-mode/reset; mobile clean PDF, keyboard tabs and recoverable request errors. The final production run passed all four in 8.7 seconds.
- Desktop 1440px, tablet 900px and mobile 390px renders inspected. The final vault separation, readable result tables, focus handling, no horizontal page overflow and one restrained peach trigger surface were checked.
- SHA-256 comparison of all 27 pre-existing Python files: zero changed or removed. Git reports no changes to the existing `ui/` HTML pages or backend modules from this work.

Screenshots and browser artifacts are under `frontend/reports/`, ignored by the frontend's local `.gitignore`. Initial reference screenshots are under `agentx/.frontend-review/`. Package cache and all new project artifacts remain inside `agentx/`.

## Running URLs

- New React playground: `http://localhost:18084/playground`
- Existing unchanged backend and legacy page: `http://localhost:18083`
- Frontend start helper: `frontend/start-local.ps1` (or `-SkipBuild` after building).

Sandbox and Audit links forward to the original HTML pages through Next.js rewrites. Provider credentials remain on the Python backend. The frontend uses the backend's existing readiness information and reports the actual runtime/fallback returned by its API.
