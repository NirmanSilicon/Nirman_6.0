## Typography and icon refinement — 0.7.1

Inter regular/medium/semibold/bold replaces Manrope throughout shared typography. Consistent Feather line icons replace mixed outline/filled icons through a shared semantic map, including navigation, forms, upload, analysis and logout. Enlarged dashboard labels, reduced heading tracking, tabular monetary figures, formal greeting and planner copy. Existing motion and backend integration remain.

Typecheck and lint passed. Phone-size browser review covered dashboard, cashflow amounts and icons; local preview-account login passed. Physical Android visual/performance testing remains outstanding.

## Blue dashboard redesign — 0.7.0

Paytm-inspired light visual hierarchy with UQUAL branding: blue assessment card, service grid, observed cashflow bars, CreditTwin feature card and financial snapshot. All service tiles navigate to existing routes. Native stack transitions respect reduced motion; peer tabs remain instant. Reanimated 4 provides 120ms press feedback and 240ms staggered card entrances, disabled for reduced-motion preferences. Refresh uses the native RefreshControl.

Validation: TypeScript and Expo lint passed. Phone-size browser sign-in and cashflow navigation checked using local generated data. Physical-device release performance is not yet verified; test press interruption, reduced motion, large text, keyboard and scrolling on the slowest supported Android.

## Welcome and authentication redesign — 0.6.0

Teal illustration hero and rounded white sheets for welcome, login and signup. Transparent UQUAL branding, custom cashflow SVG artwork, labeled icon fields, password visibility control, signup password confirmation and explicit storage consent. Switching forms clears passwords and resets scroll position. Existing email/password backend authentication is preserved.

APK: `../artifacts/mobile-v0.6/UQUAL-0.6.0-auth-cloud-arm64-preview.apk`.
Browser checks at 390×844: welcome, signup form, login form, password reveal, empty-email validation, successful sign-in using an existing local preview account. Physical-device keyboard behavior and new-account creation were not repeated in this UI pass.

## Home redesign — 0.5.0

Reference-inspired open home dashboard: segmented 0–100 dial, cream/mint gradient, Overview/Cashflow/Buffers selectors, real statement metric cards, and floating navigation with an active-screen pill. No bureau integrations or fabricated payment-history factors are displayed. Uses `assets/brand/uqual-transparent.png` for shared headers, splash, app icon, adaptive foreground and favicon. Original supplied images remain available.

APK: `../artifacts/mobile-v0.5/UQUAL-0.5.0-home-cloud-arm64-preview.apk`.
Phone-size browser checks: local preview-account sign-in, overview, cashflow switch, buffer switch, transparent header, floating navigation. TypeScript and Expo lint passed. Physical-device verification remains outstanding.

## Light UI release — 0.4.0

Uses the supplied UQUAL wordmark and app icon, a light navy/emerald palette, white score cards, blue cashflow charts, and matching forms and navigation. The supplied alternate logo is RGB, not alpha-transparent; its original file is retained in assets/brand.

APK: `../artifacts/mobile-v0.4/UQUAL-0.4.0-light-cloud-arm64-preview.apk` (development signing, arm64).
Hosted API: https://uqual.80-225-245-31.sslip.io

Verified: TypeScript, Expo lint, Android release build, APK signature and version, packaged HTTPS origin; browser phone-size welcome, local-account login, score dashboard, analysis navigation and upload form. Physical-device testing of this release remains outstanding. Scoring/model validation status is unchanged.

Current cloud preview: [UQUAL v0.3 APK](../artifacts/mobile-v0.3/UQUAL-0.3.0-cloud-arm64-preview.apk), connected to `https://uqual.80-225-245-31.sslip.io`. Signup/login and queued upload API verified publicly. Trial server shutdown: 7 December 2026, 05:30 IST. This APK is development-signed; physical-phone installation remains to be checked. See [deployment status](../docs/PUBLIC_DEPLOYMENT.md).

# UQUAL Personal — Android v0.3 source

**v0.3 connection update:** signup/login use the real personal API. PDF/CSV/XLSX uploads now use durable processing jobs, with progress/cancellation in My vault and normalized ledger previews. Set `EXPO_PUBLIC_API_URL` when building the hosted version. [Public deployment instructions](../docs/PUBLIC_DEPLOYMENT.md) cover the prepared Oracle Always Free setup and HTTPS APK build. The cloud host and connected v0.3 APK are now available; see current status above.

An Android app with a charcoal/violet design inspired by the supplied references, actual personal accounts, an encrypted statement vault and live integration with the existing synthetic cashflow model. It is a local preview, not a production lender or UPI payment app.

## Start using it

The installable ARM64 preview is `../artifacts/mobile-v0.2/UQUAL-0.2.0-arm64-preview.apk`. It uses the project's development signing key and can update the v0.1 preview package (`in.uqual.personal`). It requires the Python backend; model execution is server-side.

From the repository root:

```bash
source .venv/bin/activate
python -m pip install -e .
python scripts/run_mobile_backend.py
```

Open the app and create an account using a name, email and password of 12–128 characters. Email ownership is **not verified** and no email/OTP/reset provider is connected. Do not use this as proof of identity. The app uses personal session tokens, not the server's developer API key.

Android emulator default: `http://10.0.2.2:8000`. The browser preview defaults to `http://localhost:8000`. Change this under **Development server → Configure** on the sign-in/register screen.

For a physical phone on the same private Wi-Fi:

```bash
python scripts/run_mobile_backend.py --host 0.0.0.0
ipconfig getifaddr en0  # Mac Wi-Fi address
```

Enter `http://<computer-private-IP>:8000` in the app. The computer and phone must be mutually reachable. Local HTTP is for development; a deployed server must use HTTPS. The production EAS profile sets `UQUAL_ALLOW_LOCAL_HTTP=false`. Do not publish the Metro server or forward the development API to the internet.

## What works

- Onboarding, actual password registration/sign-in, protected Expo Router navigation and revocable sessions.
- Home with a segmented 0–100 demo gauge, statement totals, actual saved-assessment history and quick actions.
- Analysis with monthly filtering, credits/debits chart, balances and the ten measured model inputs. These are not invented factor scores.
- Native CSV/PDF/XLSX selection and explicit consent to analysis **and encrypted storage**, with exact statement end date/date format.
- Private vault with encrypted original statement/result storage, normalized ledger preview, selection of older assessments, duplicate handling and statement deletion.
- CreditTwin with server-calculated EMI and eight income/expense scenarios.
- Passport summary sharing through the device's share sheet; profile/privacy page, sign-out and password-confirmed account deletion.

The index remains synthetic-demo-only. Its formula is 100 × (1 − model-estimated probability of a simulated stress event), not an empirical Indian probability of default or a CIBIL score. No bank integration, loan approval, UPI transfer or reward is implemented.

## Sample and CSV requirements

**Try sample** runs the actual model on a generated history without saving it. For an upload fixture, use `demo/sample-statement.csv`, end date **2022-03-31**, format **YYYY-MM-DD**. That frozen fixture returns **45.49/100**. Uploading it deliberately saves a generated CSV, whereas the Try sample action does not create a vault record.

Required bank-style columns: `Date, Description, Debit, Credit, Balance`. Optional: `TransactionID, Category`. Normalized UQUAL CSVs also work. Exactly one INR account per upload; preserve same-day bank ordering. Credits are not automatically income and category labels are supplied, not learned from narration.

Supply the actual statement end date, including quiet days after its last transaction. The scorer considers at most the last 365 days and requires 90 observed days, 20 transactions, two complete months and reconciled balances. Unsupported/insufficient inputs may return observations with no score. Source authenticity/completeness is not established by passing reconciliation.

Uploads: maximum 10 MB and 50,000 rows. Vault: 100 records / 100 MB source data per user. Duplicate bytes plus end date reuse the saved assessment; re-scoring old records under a future model version is not implemented. Accounts are not combined into a portfolio score. PDF and Excel are not supported yet.

## Storage and access

`run_mobile_backend.py` sets `UQUAL_ACCOUNT_DIR=data/private/personal-accounts` unless overridden. For manual uvicorn startup, set that variable yourself, plus the existing `UQUAL_API_KEY` for the separate developer endpoints. Without an account directory, `/v1` account operations return 503. `/v1/info` reports availability.

The account directory contains `personal.sqlite3` and `encryption.key`, created with owner-only permissions. Passwords use salted scrypt, session tokens are stored as SHA-256 hashes, and source CSVs, assessment payloads and account profiles use AES-256-GCM with random nonces and owner/record-specific authenticated data. IDs, dates, sizes, content hashes and consent audit metadata are not all encrypted; this is not SQLCipher. The key is on the same machine, not in a managed key service. An attacker with access to both it and the database can decrypt the records. Back up/protect the key separately; startup fails if it is missing or does not match the database.

Statements/results are retained until the user deletes them or their account. Statement deletion removes its encrypted source/result and retains a minimal deletion audit event. Account deletion removes account-owned rows, consent records and sessions by foreign-key cascade. SQLite secure deletion is enabled; independent backups, filesystem snapshots and previously shared copies are outside application deletion. No compliance certification or secure physical erasure guarantee is claimed.

Sessions expire in seven days. Logout revokes the current session; an offline sign-out can clear the device token without successfully notifying the server, which then expires normally. Android uses SecureStore. Web credentials are memory-only, so reloading the preview requires sign-in. The legacy v0.1 developer connection is not reused. Temporary picker/HTTP multipart files may be created by the framework/OS; originals remain with their owner.

## Develop and build

```bash
cd mobile
npm ci
npm run web          # local preview, port 8081
npm run android      # native development build
npm run typecheck
npm run lint
npx expo install --check
npm run build:android
```

Build output: `android/app/build/outputs/apk/release/app-release.apk`. SDK 55 / React Native 0.83, Android SDK 36, installed NDK 28.2 and Java 21/Gradle-provisioned Java 17 are used here. The build defaults to ARM64. Source-retained fixes are `scripts-fix-toolchain.cjs` (React Native Foojay/Gradle compatibility) and `plugins/with-ndk.cjs`. Native directories are generated by Expo prebuild, not manually maintained.

Release variant means bundled JavaScript, not production signing/readiness. `eas.json` includes internal APK and production AAB profiles; cloud builds need your own Expo account/signing configuration. Never embed a database key or developer key in the APK.

Backend verification from the root:

```bash
.venv/bin/pytest -q
.venv/bin/ruff check src tests scripts
```

Current delivery evidence and limits: `../docs/ANDROID_PHASES.md` and `../artifacts/mobile-v0.2/verification.json`. Source routes live in `src/app/`, reusable UI in `src/components/`, and session handling in `src/session.tsx`.

Public deployment still requires verified email/recovery, HTTPS, managed secrets, stronger distributed throttling, operational retention/backups, dependency upgrades and independent security/device testing. The SDK 55 tooling tree still reports npm advisories; they have not been represented as resolved. No public deployment or store submission was performed. PDF/OCR, Excel, category correction, institutional sharing and independent Indian repayment validation remain later work.
