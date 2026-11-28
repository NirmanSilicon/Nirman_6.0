# EMBRYOCASE
### Embryo Data & Research Management System

**EmbryoCase** is a research-grade, centralized embryo data management and analysis platform engineered for reproductive biology laboratories and clinical embryologists. It provides centralized administrative ownership, multi-factor credentialed access, private non-destructive image repositories from Day 1 to Day 6+, Fabric.js vector annotations, side-by-side comparative analysis, clinical observation records, audit trails, and backup synchronization.

---

## 1. System Architecture & Technology Stack

- **Backend:** PHP 8.3+, Laravel 13, Composer 2
- **Database:** MySQL 8 (production & XAMPP ready) / SQLite (zero-config local runtime)
- **Frontend:** Monochromatic Scientific Design System, Bootstrap 5.3.3 (local), AJAX, Vanilla JS
- **Vector Image Annotation:** Fabric.js 5.3.1 (integrated offline in `public/vendor/fabric/`)
- **Image Architecture:** Private, non-destructive storage on the `local` disk (`storage/app/private/private/embryos/`), streamed only through authenticated routes
- **Authentication & Security:**
  - Admin: Registered Email + 6-digit Google Authenticator (TOTP) code
  - Embryologist: 3-step wizard (Full Name → Special Key → Registered Email) + 6-digit Google Authenticator (TOTP) code
  - Email OTP is used for password reset

---

## 2. Active Credentials

> Credentials are not published in this repository. Create your own accounts locally:
>
> ```powershell
> .\artisan.cmd embryocase:install --name="Admin" --email="admin@example.com" --password="ChangeMe123!"
> ```
>
> Embryologist accounts are then provisioned from the Admin console, which displays the generated Special Key once.

### A. Central System Administrator
- **Portal URL:** `http://localhost:8000/login/admin`
- **Email:** `<your-admin-email>`
- **Role:** Administrator (Central database ownership, staff management, case oversight, backups)
- **2FA Verification:** Google Authenticator (TOTP) code. Scan the QR code on first login.

### B. Clinical Embryologist / User
- **Portal URL:** `http://localhost:8000/login`
- **1. Full Name:** `<embryologist-name>`
- **2. Special Key:** `<issued-by-admin>`
- **3. Registered Email:** `<embryologist-email>`
*(Step-by-step credential verification, followed by a 6-digit Google Authenticator code)*

---

## 3. How to Launch the Application

First-time setup:

```powershell
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate --seed
```

Then start the server. With the portable PHP in `tools/php`, double-click `serve.cmd` or run `.\artisan.cmd serve --port=8000`. With PHP on your PATH, run:

```powershell
php artisan serve --port=8000
```

Open your browser at:
```
http://localhost:8000
```

---

## 4. Key Functional Modules

### 1. Monochromatic Scientific UI
Strict scientific palette conforming to medical imaging systems:
- Pure White (`#FFFFFF`) & Off-White (`#FAFAFA`)
- Pure Black (`#000000`) for primary typography and buttons
- Technical Grays (`#E5E5E5`, `#A0A0A0`, `#404040`) for borders and metadata
- No generic SaaS gradients, illustrations, or neon styling.

### 2. Multi-Layer Authentication & Special Key Management
- Embryologists pass Name, Special Key and Email checks step by step, then a Google Authenticator code, on every session.
- Special Keys are cryptographically hashed (`special_key_hash`) and never stored in plaintext.
- The authenticator QR code and key are shown only during first-time setup. After that, only an Administrator can reset a user's authenticator.
- Login, authenticator and password-reset attempts are rate limited per IP to block code guessing.
- Every page sends security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). Signed-in pages are marked `no-store`, so patient data isn't kept in the browser cache after logout.
- `robots.txt` blocks search engines from indexing the app.
- Administrators can activate, deactivate, suspend accounts, regenerate keys, revoke keys or reset 2FA at any moment.

### 3. Embryo Case Lifecycle & Day-Wise Repository
- Sequential internal Case IDs: `EMB-YYYY-XXXX` (e.g. `EMB-2026-0001`).
- Day 1 to Day 6 dynamic folder structures automatically created in private storage.
- Dual-view interface:
  - **Folder View:** Structured directory tree with image galleries and observation records.
  - **Timeline View:** Chronological developmental timeline ordered by 24h acquisition timestamps.

### 4. Non-Destructive Scientific Annotation Editor (Fabric.js)
- **Left Toolbar (9 Tools):** Selection, Freehand Pen, Highlighter Brush, Straight Line, Arrow, Circle, Rectangle, Text Box (re-editable after placement), Eraser.
- **Top Toolbar:** Undo/Redo, Zoom In/Out/Reset, Clinical Marker Color Picker, Stroke Width Slider, Text Size Selector, Save, Cancel.
- **Storage Convention:**
  - Raw microscopy image untouched: `09-00-00.png`
  - Flattened preview generated separately: `09-00-00_E.png`
  - Vector coordinates & objects preserved in JSON: `09-00-00.json`
  - Reopening the image restores all vector objects for continued scientific editing.

### 5. Side-by-Side Dual-Viewport Comparison
- Compare Original vs Edited (`_E.png`).
- Compare across developmental days (e.g. Day 1 vs Day 2, Day 2 vs Day 3).
- Independent pan and zoom controls for each viewport.

### 6. Clinical Observations
- Independent clinical notes linked by author, timestamp, development day, and optional specific image reference.

### 7. Export & Backup Synchronization
- Single-case ZIP export (`EMB-2026-0001.zip`) containing `Case_Metadata.json`, Day folders, original files, edited files, and annotation JSONs.
- Administrator Backup Console: Generates `full`, `database` or `images` ZIP archives (database file or SQL dump + all stored embryo images) downloadable directly to the Admin's PC for offline synchronization.

### 8. Day Management & Trash
- Add Day 7+ or delete any day. Deleting a middle day shifts later days down and keeps all their image, edit and annotation file paths correct.
- Deleted images stay in a 24-hour trash and can be restored or permanently deleted.

### 9. Error Handling
- Form validation errors are shown at the top of every workspace page.
- Branded monochrome error pages for 403, 404, 419, 429, 500 and 503.

---

## 5. Automated Verification & Testing

To run the automated PHPUnit test suite:

```powershell
.\artisan.cmd test
```

All 24 tests (170 assertions) verify:
- Security gateway redirection
- Step-by-step embryologist login, admin login and lockout
- Google Authenticator setup and session authorization
- QR code and key hidden after setup, and no self-service 2FA reset for enrolled users
- Rate limiting of authenticator code attempts
- Sequential Case ID generation (`EMB-YYYY-XXXX`)
- Non-destructive Fabric.js vector saving and flattened preview generation
- Image delete, day delete and path shifting after deleting a middle day
- Admin 2FA reset, image backups, error message display and security headers
