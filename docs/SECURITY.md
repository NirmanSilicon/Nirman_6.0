# Security Model

## Login flows

| Role | Steps | Then |
|---|---|---|
| Embryologist | `/login` wizard: 1) full name → 2) Special Key (bcrypt-checked) → 3) email | Google Authenticator (TOTP) code |
| Admin | `/login/admin`: email only | Google Authenticator (TOTP) code |

- Passing the first stage stores `pending_auth = {user_id, email, role}` in the session. `/login/otp-verify` then checks the TOTP (`Google2FAService`: RFC 6238, 30 s step, ±1 window). On success it calls `Auth::login`, regenerates the session and logs `login_success`.
- **No password is checked at login.** Passwords are used only by the forgot-password flow: an email OTP (bcrypt-hashed, expiring, with limited attempts), then a new password. That also deletes the user's other DB sessions.

## TOTP enrolment

- The QR code and manual key are shown **only while `google2fa_enabled` is false**, i.e. before the first successful code.
- `/login/otp-resend` rotates the secret only before enrolment. For an enrolled user it is refused and logged as `google2fa_reset_blocked`.
- A lost device needs an admin reset: `POST /admin/embryologists/{id}/reset-2fa`.

## Rate limits

| Layer | Limits |
|---|---|
| Controller (`RateLimiter`) | admin email 5 per 5 min; wizard step 1 10 per 5 min per IP; steps 2–3 7 per 5 min |
| Route (`throttle:` per IP per minute) | wizard POST 20, admin email 10, TOTP verify 6, reset-code verify 6, otp-resend 3, forgot-password 3 |

Over the limit, the routes return 429 and the controllers return a lockout message.

## Authorization

- `admin` middleware (`EnsureAdmin`): signed in, active, admin. A guest is redirected to `/login/admin`; a non-admin gets 403.
- `embryologist` middleware (`EnsureEmbryologist`): signed in and active. Admins pass too.
- Ownership is checked inline in every case, image and observation action (see `CONVENTIONS.md`).

## Headers and caching

`App\Http\Middleware\SecurityHeaders` is appended to the `web` group. It sets:
- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: same-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

For signed-in users it adds `Cache-Control: no-store, private`. Images are streamed with `private, no-store`. `public/robots.txt` disallows all crawling.

## Data protection

- Special keys, passwords and OTPs are bcrypt-hashed. The TOTP secret is stored in plaintext but hidden from serialization.
- `ActivityLog::record` strips password, OTP and key fields from metadata.
- Images are never public. They're stored privately and streamed after an ownership check.

## Known weaknesses

1. With `APP_DEBUG=true`, the OTP screen prints the current TOTP code. **Always set `APP_DEBUG=false` outside local development.**
2. Wizard step 1 reveals whether an embryologist name exists.
3. There is no password factor. An enrolled account is protected by its TOTP device alone.
4. Before first enrolment, anyone who passes the first stage can enrol their own authenticator. Enrol new accounts promptly.

## Credentials in the repo

- Tracked files use placeholders only:
  - emails: `admin@example.com`, `embryologist@example.com`, `embryologist2@example.com`
  - password: `ChangeMe@123`
  - special key: `DEMO-KEY-0001`
- Real values stay in the gitignored `local-secrets/` folder and must never be committed.
