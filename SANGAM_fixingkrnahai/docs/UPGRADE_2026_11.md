# Upgrade 2026-11: inspection map, what changed, and what is verified

This pass started from the existing build (a backup of the untouched project was made first, outside the project folder: `SANGAM_BACKUP_before_upgrade_2026-11-29.tar.gz`, without `node_modules`). The architecture was kept: static frontend with one script per feature and the shared `window.Sangam` helpers, Node + Express + `ws` backend, JSON-file stores, in-memory conversations. No dependency was added.

## 1. Inspection map (before changing anything)

| Feature | Found | Notes from inspection |
|---|---|---|
| Speech to text | Functional (`app.js`) | Editable review box, never auto-sends, permission and unsupported-browser messages, auto-restart. Needs Chrome/Edge and their online speech service. |
| Text to speech | Functional | Voice picker, rate, stop, repeat, cancel-before-speak (no overlap). |
| OCR | Functional | Bundled Tesseract (English), preprocessing, confidence, edit, read aloud, send after review. |
| Live captions | Functional | Captions in Speak and caption; large caption of the newest chat message for people who receive as captions. Speaker named in the chat. |
| Sound alerts | Functional | Real YAMNet model locally, confidence, cooldowns, optional flash/vibration/speech. Synthetic audio only in tests. |
| Sign recognition | Functional within stated limits | Real ISL (bundled) and ASL (install on request) word models, personal recogniser, held poses, editable result. Not sentence translation. |
| Access profile | Functional, single profile | Stored per device; no named profiles. |
| Phrase board | Functional | Categories, custom tiles, compose, edit, speak, send, duplicate guard. |
| Emergency | Functional | Session-only alert, acknowledgement, "not acknowledged" honesty, show-to-person and dialer fallback. |
| QR sessions | Functional | Tokens, host key, participant keys, expiry, end, reconnect grace. |
| Turn management | Partial | Claim, pass, "more time" only; a second simultaneous claim was simply refused; no queue, statuses, "finished" or clarification signal. |
| Haptics | Partial | Ten patterns with test and on/off, but inside the Access profile; no master switch, no "important notification" or "your turn", no per-pattern rhythm. Rebuilding the card wiped the cards below it (bug). |
| Receive-side routing | Functional but not a module | `SangamOut.deliver` presented messages per the recipient's profile; senders called the chat directly; no normalisation step, no fallback logic. |
| Human assistance | Partial | Request/accept/complete/cancel with keys; no consent, registration, verification, feedback, reporting, moderation, availability honesty or organisations. In-memory volunteers. |
| Organisation partnerships | Missing | |
| Status list ("What comes next") | Stale row | Said the ISL model was unavailable although it is bundled. |
| Tests | 19 suites (Playwright installed later in this pass); the original fails 13 accessibility, 3 sign-camera and 3 sign-video checks here | `test-reliability.js`: 2 checks failed on Windows because the test never used the server's Windows shutdown hook. |

## 2. Bugs found and fixed

1. **Volunteer "Accept" sent the volunteer to the sign-in page.** `assets/account.js` has a page-wide handler for `[data-act]` buttons with its own `accept` action (interpreter requests); the volunteer card used `data-act="accept"`, so both ran. Volunteer buttons now use `data-vact`. (Pre-existing; found in the browser.)
2. **Guest notice filled a whole screen** on every dashboard section (inherited `min-height: 100vh` from `.ax`). Fixed in `account.css`. (Pre-existing.)
3. **Changing the haptic pattern style deleted the Deafblind and Your-data cards** (the rebuild replaced the whole `#profileExtra`). Haptics now render in their own section. (Pre-existing.)
4. **`server/test-reliability.js` on Windows**: now uses the server's existing IPC shutdown hook there. 6/6 pass.
5. Stale ISL row in "What comes next" corrected.

## 3. New and changed files

New: `assets/modemesh.js`, `assets/profiles.js`, `assets/converse.js`, `assets/orgs.js`, `server/assist.js`, `server/test-upgrade.js`, `test-modemesh.js`, `docs/MODEMESH_ARCHITECTURE.md`, `docs/HUMAN_ASSISTANCE.md`, this file.

Changed: `index.html` (three sections, scripts), `assets/app.js` (profile fields, visual-alert output, navigation, per-person speech settings, sends through MODEMESH), `assets/outputs.js` (haptic section, new patterns, custom rhythms, exports for MODEMESH), `assets/connect.js` (normalisation on every send, turn UI), `assets/assist.js` (rewritten on the same IDs), `assets/emergency.js` (respects the vibration switch), `assets/access.js`, `assets/next.js`, `assets/account.js`, `assets/account-dash.js`, `assets/styles.css`, `assets/account.css`, `server/server.js` (assist module, turn queue and statuses), `server/db.js` (per-store collections), tests (`smoke-test.js`, `test-reliability.js`, `test-accounts.js`, `test-e2e.js`, `test-access-browser.js`, `test-browser.js`, `test-a11y.js`, `run-all-tests.js`), `package.json`, `.env.example`, `README.md`, `CHANGELOG.md`, `TEST_REPORT.md`, `docs/API_DOCUMENTATION.md`, `docs/ACCESSIBILITY_GUIDE.md`.

## 4. Integration paths and how each was exercised

| Path | How it works now | Exercised |
|---|---|---|
| Speech to text → MODEMESH → recipient captions / speech | `sendToChat` → `SangamMesh.send` (reviewed) → chat → recipient device `SangamMesh.receive` | Node (routing) + browser (chat delivery with captions); no real microphone |
| Phrase board → MODEMESH → recipient's outputs | same | Node + browser (Two-way conversation) |
| OCR → MODEMESH | same; Two-way conversation can also import the reviewed photo text | Node |
| Sign recognition → review → MODEMESH | `sign.js` → `sendToChat({source:"sign", via})` | Node (normalisation, review rule); no real camera |
| Emergency → alert → acknowledgement | unchanged workflow, now normalised; vibration respects the switch | existing browser suite (not re-run here) |
| Turn management → both participants | server `turnState` broadcast | Node (real WebSockets, 3 clients) + browser (2 tabs) |
| Haptics → communication events | received, sent, connection lost, emergency, your turn, turn requested, clarification, volunteer accepted | browser with a recording stand-in |
| Human assistance → request → volunteer | consent, registration, accept, choose to open | Node (73 checks incl. organisations) + browser (2 tabs) |
| Profile → MODEMESH → preference-based delivery | `SangamProfiles.delivery(id)` | Node + browser |

## 5. Limitations that remain

See `TEST_REPORT.md` → "Upgrade 2026-11". In short: the full automated run (with Playwright) is 1,197 passed, 0 failed, after adding the sign-recognition no-hands guard; no real microphone, camera, vibration motor, Braille display or screen reader, no second physical device, no real volunteers or organisations, no email service.
