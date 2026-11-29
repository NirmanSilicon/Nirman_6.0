# Human assistance and organisation partnerships

Server: `server/assist.js`. Interface: `assets/assist.js` (Human assistance section), `assets/orgs.js` (Organisation partnerships section). Tests: `server/test-upgrade.js`, `server/smoke-test.js`, `test-e2e.js`.

**Status: SANGAM has no partner organisations and no verified volunteers.** Nothing is pre-loaded: no demonstration organisations, volunteers or badges. The directory says so. The flows below work end to end against the real server, but no real volunteer, moderator or organisation has used them.

Human assistance is always optional. Volunteers are described as helpers, never as certified or qualified interpreters.

## Person asking for help

1. **Request assistance**: category (language, communication support, accessibility guidance, sign-language help by a volunteer), preferred language (required), preferred communication method, optional short description, and optionally "volunteers of <approved partner>".
2. **Consent**: a checkbox "volunteers can see this request" is required (the server also refuses without it). No name, phone or address is asked for; the form says not to include them.
3. **Availability honesty**: before and after sending, the page says how many registered volunteers are available, including "no volunteer is available right now".
4. **Status**: Pending → Accepted → Completed / Cancelled. When accepted the person sees the volunteer's display name and **Not verified** or **Verified by <who>**.
5. **Consent before connecting**: accepting does not connect anyone. The person chooses **Open conversation**, or **Ask for a different volunteer** (the request goes back to the queue, that volunteer no longer sees it, the chat that had been opened is closed).
6. **End assistance session** closes the chat for both people and completes the request. **Cancel** works at any point.
7. **Feedback**: once completed, a 1–5 rating and optional comment, once.
8. **Report or block**: reason + optional note. It closes any open chat, returns the request to the queue, and stores an opaque volunteer reference on this device so that volunteer never sees this person's future requests. The reference cannot be turned back into the volunteer's identity.

Requests live in server memory only and expire after `ASSIST_TTL_MINUTES` (default 180). What a person asked for help with is never written to disk (checked by `server/test-upgrade.js`).

## Volunteer

1. **Register**: display name, languages, help categories, optional skills, availability, and acceptance of the **code of conduct** (required; the server refuses unregistered volunteers).
2. **Availability**: Available (sees new requests), Busy (set automatically while helping; still sees requests), Offline (sees none).
3. **Requests**: accept or decline (decline is personal: the request stays open for others), report a request, active sessions with Open conversation and Complete.
4. **Verification**: "Ask to be verified" (pending). Only an administrator or the volunteer's approved partner organisation can verify. The badge always names who verified.
5. **Organisation**: enter an approved partner's join code; the organisation approves the affiliation.
6. **Feedback summary** (count and average). **Delete my volunteer profile** removes it from the server.

The volunteer identity is a random id + key held in this browser (`localStorage`). The server stores only a SHA-256 hash of the key.

## Moderation

* Reports carry a reason and an optional note; never requester contact details.
* Three open reports about a volunteer **suspend** them automatically (Offline, cannot accept) until an administrator reviews.
* Administrators (header `X-Admin-Token`, set `ASSIST_ADMIN_TOKEN` on the server) can verify, reject, suspend, unsuspend, and mark reports reviewed, actioned or dismissed. Without the token, administration answers 503 "not configured" and nothing can be verified.

## Organisation partnerships

1. **Enquiry** (public form): organisation name, description, types of assistance, languages, approximate volunteer capacity, contact person and email (private, administrators only), website, optional public contact, and consent to store the details. The enquirer gets a **reference** and a **key** (shown once; SANGAM cannot email it).
2. **Status**: received → under review / more information needed → approved, declined, or later suspended. The enquirer checks it with reference + key.
3. **Directory**: only approved partners, with public fields. Empty until a real partner is approved.
4. **Organisation console** (same reference + key, approved partners only): volunteer join code; approve, verify ("verified by <organisation>"), un-verify or remove volunteers; requests directed to the organisation, with **assignment** to one of its approved volunteers (only that volunteer then sees it, and can still decline); edit the public profile.
5. Suspending or declining an organisation removes it from the directory, and its open requests are reopened to all volunteers with a note.

## Persistence and configuration

| Variable | Meaning |
|---|---|
| `ASSIST_DATA_FILE` | JSON file for volunteer profiles, organisations and reports (default `data/sangam-assist.json`, not served to browsers). Keys are stored as hashes. |
| `ASSIST_ADMIN_TOKEN` | Enables administration. Use a long random value; keep it secret. |
| `ASSIST_TTL_MINUTES` | How long requests live in memory (default 180). |

Single server process only (same limit as the accounts store). The repository-style functions in `server/assist.js` are the only code touching this data, so a real database can replace `createStore` later.

## Onboarding real partners later

1. Set `ASSIST_ADMIN_TOKEN` and deploy over https.
2. The organisation sends the enquiry; an administrator reviews it in **Organisation partnerships → Administrator review** (contact details are visible there only).
3. On approval the organisation opens its console with its key, shares the join code with its volunteers, approves and, where it has actually checked them, verifies them.
4. Before going live, add a mail sender for status changes (not included), a written moderation policy, and a data-retention policy for reports.

## Not verified

No real volunteers, organisations or moderators; no screen-reader run of these screens (axe-core showed no violations); no load testing; no email.
