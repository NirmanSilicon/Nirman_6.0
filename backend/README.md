# PAUSEPAY — Backend Package

This fills in everything your handoff doc flagged as missing: full RLS
policies, and working bodies for all four RPC functions, on top of the table
structure reconstructed from your screenshots. It's written to match your
existing Supabase project (`xmoyxkvbrbrsrdnudiqk.supabase.co`) and the exact
function signatures you saw in the SQL Editor.

**Read `FLUTTERFLOW_INTEGRATION.md` before wiring anything up** — inspecting
the APK turned up something that changes how you'll connect this.

## What's in here

```
sql/
  00_FULL_MIGRATION.sql   <- paste this one file into the Supabase SQL Editor, run once
  00_extensions.sql       <- same content, split into individual numbered files
  01_tables.sql              (use these instead if you prefer separate
  02_indexes.sql              Supabase CLI migrations)
  03_functions.sql
  04_triggers.sql
  05_rls_policies.sql
  06_grants.sql
tests/
  00_mock_supabase_auth.sql  <- stands in for Supabase's built-in auth schema
  01a_seed.sql                  so you can test locally before touching the
  01_functional_tests.sql       real project. Not part of the deployment.
FLUTTERFLOW_INTEGRATION.md  <- how to connect this to your friend's frontend
.env.example                <- only relevant if some part of this is a
                                hand-written Dart/JS client, not FlutterFlow
```

## What's confirmed vs. what I added

Your handoff doc and schema file only had what was visible in dashboard
screenshots — the table columns and function *signatures*, not the RLS
policies or function *bodies*. Every SQL file has inline comments tagged:

- `[CONFIRMED]` — matches what you actually saw in the dashboard.
- `[ADDED]` — new: a constraint, default, index, column, or an entire
  function body I wrote to make the signature actually do something.

The one open question I couldn't resolve: **`profiles` has a 4th column**
whose name wasn't visible in your screenshots. I used `email` (the most
common pattern — client code can't read `auth.users` directly, so the email
gets mirrored into `profiles`). If the real column is something else
(`avatar_url`, `phone_number`...), open `01_tables.sql` and rename it —
nothing else in the schema depends on that column being called `email`.

## How to apply it

**Easiest — Supabase SQL Editor:**
1. Open your project → SQL Editor.
2. Paste the contents of `sql/00_FULL_MIGRATION.sql`.
3. Run it. It's idempotent, so re-running it later (e.g. after an edit) is safe.

**Supabase CLI, as versioned migrations:**
```bash
supabase migration new pausepay_backend
# copy sql/01_tables.sql through sql/06_grants.sql into the generated file,
# in that order (skip 00_FULL_MIGRATION.sql, it's the same content combined)
supabase db push
```

## What each function actually does now

| Function | What it does |
|---|---|
| `analyze_payment_hybrid_v1(payee_name, payee_upi, amount, payment_note)` | Scores a payment 0–100 from four signal groups — a previously-reported scam identifier, a first-time/untrusted recipient, a high amount, and urgency/KYC/lure keywords in the note — then inserts the result into `payment_analyses` and returns it as JSON (including the new row's `id`, which the frontend needs to open an approval request). |
| `check_scam_identifier(identifier_type, identifier)` | Looks up a UPI VPA/phone against `scam_reports` and returns a flag, a count, and up to 3 recent descriptions — with no reporter identity attached. |
| `report_scam(identifier_type, identifier, description)` | Records a scam report under the caller's own id. Other users never see who filed it (enforced by RLS, not by the function) — that's what keeps it "anonymous" the way the app's copy describes. |
| `respond_to_payment_request(request_id, response)` | Lets the linked guardian approve/decline a pending request. Rejects anyone else, and rejects responding twice. |

Risk thresholds (₹5,000 / ₹25,000) and the keyword lists are reasonable
starting points pulled from your own app's UI copy ("Urgent KYC update",
"refund", "lottery", etc.) — not confirmed values from your original logic.
Tune them in `03_functions.sql`.

## What I verified by actually running it

Rather than just reasoning through the SQL, I stood up a local Postgres 16,
built a mock `auth` schema (the parts of Supabase Auth this depends on:
`auth.users`, `auth.uid()`), applied the full migration, and ran it as a
non-superuser role with RLS actually enforced. All of the following passed:

- A routine low-value payment scores low; a high-value payment with
  urgent/KYC language scores high (95/100) and gets the right recommendation.
- A second payment to the *same* VPA no longer gets flagged as first-time.
- A VPA already reported via `report_scam` immediately scores high when
  `analyze_payment_hybrid_v1` is run against it.
- A trusted contact's saved VPA is never flagged as first-time.
- A child can request approval from their accepted guardian; an unrelated
  stranger trying the same thing is rejected by the integrity trigger before
  it even reaches RLS.
- The guardian can see *only* the specific analysis tied to a request made
  to them — not the child's other payment history.
- A stranger sees zero rows from either table. The guardian can't approve
  the same request twice.

You can re-run this yourself — see "Re-running the tests yourself" below —
or just trust the output; it's deterministic.

### Re-running the tests yourself

You'll need a local Postgres 16+ with `pgcrypto` available.

```bash
createdb pausepay_test
psql -d pausepay_test -v ON_ERROR_STOP=1 \
  -f tests/00_mock_supabase_auth.sql \
  -f sql/00_extensions.sql -f sql/01_tables.sql -f sql/02_indexes.sql \
  -f sql/03_functions.sql -f sql/04_triggers.sql -f sql/05_rls_policies.sql \
  -f sql/06_grants.sql
# create a login role granted `authenticated`+`anon` so RLS is actually
# exercised (see comments at the top of 01_functional_tests.sql), then:
psql -d pausepay_test -f tests/01a_seed.sql -f tests/01_functional_tests.sql
```

## Still worth doing before production

These were already on your handoff doc's "still required" list — this
package doesn't remove the need for them, it just stops blocking on them:

1. **Confirm the `profiles` 4th column** against the live table (see above).
2. **Decide on a moderation workflow** for `scam_reports` — right now every
   report lands as `status = 'pending'` and nothing automatically verifies
   or rejects one; `check_scam_identifier` currently counts `pending` and
   `verified` reports as hits, which means a single false report can flag a
   legitimate VPA. You may want a trusted/admin role to triage first.
2. **Tune the risk thresholds and keyword lists** in `03_functions.sql` to
   match whatever your original design intended — mine are reasonable
   defaults, not a reconstruction of lost logic.
3. **Rate-limit `report_scam`** at the application layer — nothing here
   stops one account from filing many reports against the same identifier.
4. **Back up the real function bodies if they still exist anywhere** (a
   Supabase project's point-in-time recovery, a teammate's local checkout,
   etc.) before relying on this replacement implementation for anything
   that matters.
