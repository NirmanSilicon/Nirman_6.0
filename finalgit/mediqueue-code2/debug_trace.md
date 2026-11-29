# Debug Trace Log

## Observation
- `worker/lib/email.ts` line 13-58 defines `sendEmailVerification` with new shape.
- `worker/lib/email.ts` line 66-111 duplicates `sendPasswordResetEmail` in new shape.
- `worker/lib/email.ts` line 161-185 duplicates `sendPasswordResetEmail` again in old shape with `bodyHtml`/`bodyText`.

## Hypothesis
There may be three definitions now: one `sendEmailVerification`, two `sendPasswordResetEmail`.

## Next Step
Inspect callers and exports to confirm only the intended one is used.
