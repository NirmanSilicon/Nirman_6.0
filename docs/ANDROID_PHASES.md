Current status: the v0.3 cloud APK is built and signed, and its public Oracle trial backend passes authenticated API integration checks. See [current deployment evidence](PUBLIC_DEPLOYMENT.md). Earlier preview milestones below are historical.

# UQUAL Android phases — v0.3 source

v0.3 source connects the app to queued PDF/CSV/XLSX processing and a build-time HTTPS origin, and adds job progress/cancellation plus normalized transaction previews. Backend v0.3 supplies these routes. Typecheck, lint, web export and API tests pass. The Oracle/HTTPS deployment package is prepared, but a hosting account/VM/hostname is still required; no internet deployment or connected cloud APK is claimed. See [deployment](PUBLIC_DEPLOYMENT.md). The v0.2 APK verification below is historical.

Updated 9 November 2026 (Asia/Kolkata).

## Delivered: reference-led redesign

The supplied references informed the charcoal background, lavender surfaces, segmented semicircle gauge, compact profile header, typography and bottom navigation. This is original UQUAL UI, not copied brand assets. Manrope is bundled, illustrations are original SVG, and the Android icon/splash were updated. Screens now use Expo Router with protected routes, native tabs and explicit upload/profile pages.

The interface does not invent bureau scores, positive score changes, loan eligibility, payment verification, rewards or 0–100 scores for each factor. Factor bars show measured magnitudes; the ten actual model inputs retain their meanings. History bars come from saved assessments, filtered to the current feature version, with a warning that different accounts/windows are not directly comparable.

## Delivered: next-phase personal account foundation

- Actual email/password registration and sign-in, with 12–128 character passwords and salted scrypt hashes (N=131072, r=8, p=1).
- Seven-day random bearer sessions; only token hashes are stored server-side. Logout revokes the current token; account erasure revokes all its sessions. Android stores its session in SecureStore; the browser preview keeps it in memory.
- A persistent SQLite account vault: original CSVs, filenames, names/emails and assessment payloads are encrypted with AES-256-GCM and owner/record-specific authenticated data. User IDs, dates, sizes, content hashes and consent audit metadata remain database metadata; this is not whole-database SQLCipher encryption.
- Per-user history, original CSV preview, statement deletion, password-confirmed account deletion and per-import consent version/time records.
- Limits of 100 statements and 100 MB source data per account, 10 MB per upload, and 50,000 transactions per statement. Transport-level body limits apply before parsing, including chunked requests. Account attempts are throttled per process/IP; concurrent password hashing is bounded.
- Duplicate CSV/end-date imports reuse the saved assessment. Files from different accounts/months are stored separately, not falsely merged. The same-file import is not a future-model re-scoring workflow.
- Model-backed sample analysis, statement scoring, cashflow drilldowns, all eight CreditTwin scenarios and user-invoked Passport sharing remain connected.

Personal routes are under `/v1`. The developer research API remains separate; its shared key cannot read personal vaults. The mobile app no longer requires that developer key. Existing v0.1 in-memory statements were never durable and are not migrated into accounts automatically.

## Verification

The delivered ARM64 APK is `artifacts/mobile-v0.2/UQUAL-0.2.0-arm64-preview.apk` (38.71 MiB), SHA-256 `08547dc75df003b66f198dddb0d8f7d1e5e678b5ac5497681f5be281c202cb0a`. Its signature verified and it installed/cold-launched successfully on the Android 15 emulator. The welcome screen was inspected; bounded post-launch error logs were empty. The Android guest received HTTP 200 from the backend at `10.0.2.2:8000/v1/info`. The package uses development signing, not a publishing key.

42 backend tests passed. TypeScript, Expo lint, dependency compatibility and web export checks passed. Android 15's emulator has a documented navigation-bar styling limitation; physical-device contrast/interaction testing remains outstanding.

Backend tests cover authentication, invalid/expired/revoked sessions, encrypted data, cross-user isolation, idempotent imports, durable reopening, key loss, deletion cascades and request-body limits, alongside the ML tests. TypeScript, Expo lint and web export were run. Build/runtime outcomes and final APK checksum are recorded in `artifacts/mobile-v0.2/verification.json`.

Live API checks used generated CSVs and disposable test accounts only: upload reproduced 45.49/100, original CSV retrieval matched byte-for-byte, duplicate import reused its record, a second account received 404 for read/delete attempts, statement erasure removed retrieval, and account erasure/logout invalidated tokens. No supplied personal bank statement was added to the vault for this testing.

Browser checks exercised registration, sign-out, sign-in and restoration of saved history using the real backend. The preview account/file is explicitly synthetic test data. Screenshots are in `artifacts/mobile-v0.2/screenshots/`. Physical-phone checks are separate from emulator/browser verification. Browser file-picker automation had a file-access restriction in v0.1; API upload tests do not establish native picker verification.

## Remaining phases

The local account foundation is implemented; this is not a public production release. Verified email/OTP, password recovery, stronger production rate limiting, managed key storage/rotation, HTTPS hosting, operational backups/erasure policy, and physical-device/security testing remain. The encryption key is an owner-readable local file beside the database; protect/backup it separately for deployment. Losing it makes saved data unreadable.

Supported text-PDF and XLSX ingestion with ledger reconciliation are implemented in backend v0.3 and connected in app source. Scanned-PDF OCR, unsupported bank layouts, category corrections and multi-account portfolio aggregation remain unimplemented. Institutional consent grants, lender identities and bank/NBFC integrations are also future work. The model remains synthetic-demo-only; the account system and redesign do not establish Indian lending validity.

For installation, server setup and build commands, see `mobile/README.md`. The v0.1 build and its verification remain in `artifacts/mobile/` as a historical baseline.
