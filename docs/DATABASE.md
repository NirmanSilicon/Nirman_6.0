# Database Reference

The schema lives in `database/migrations/`:
- The app tables are in `2026_11_11_000001_create_embryocase_tables.php`.
- `users` and the Google 2FA columns have their own migrations.

The default DB is SQLite (`database/database.sqlite`), and MySQL is supported. In the columns below, `?` means nullable.

## The two `case_id`s

| Column | Holds |
|---|---|
| `embryo_cases.case_id` | the **string** code `EMB-YYYY-NNNN`, used in URLs |
| `embryo_images.case_id`, `observations.case_id` | the **numeric** `embryo_cases.id` (FK) |
| `activity_logs.case_id` | the **string** code again (not a FK) |

Look up cases from a URL with `EmbryoCase::where('case_id', $caseId)->firstOrFail()`.

## Tables

### `users`
`id, name, email, email_verified_at?, password, role (admin|embryologist), status (active|inactive|suspended), special_key_hash?, last_login_at?, last_login_ip?, created_by? → users.id (SET NULL), remember_token?, google2fa_secret? (plaintext base32, hidden), google2fa_enabled, timestamps`

Model helpers:
- Role and status: `isAdmin()`, `isEmbryologist()`, `isActive()`, `isSuspended()`, `isInactive()`
- 2FA and key: `hasGoogle2FA()`, `resetGoogle2FA()`, `verifySpecialKey($key)`
- Relations: `embryoCases`, `uploadedImages`, `observations`, `activityLogs`, `specialKeyHistory`, `creator`, `createdEmbryologists`

### `embryo_cases` (soft deletes)
`id, case_id (unique string), embryo_number, father_name, mother_name, collection_date, collection_time, total_days (default 6), lab_notes?, additional_observations?, status (in_progress|completed|archived), user_id → users.id (CASCADE), timestamps, deleted_at?`

Model helpers:
- `generateCaseId()`: the next `EMB-{year}-NNNN`, counting trashed rows too
- `getTodayDevelopmentDayAttribute`: Day N, counted from `collection_date`
- `isTodayImageMissing()` and `getCasesWithMissingTodayImage()`
- Relations: `images`, `observations`, `trashedImages24h`

### `embryo_images` (soft deletes = 24 h trash)
`id, case_id → embryo_cases.id (CASCADE), user_id → users.id (CASCADE), day_number, filename (HH-MM-SS.ext), original_name, storage_path, capture_time, capture_date?, file_size, mime_type, width?, height?, has_edit, edited_filename?, edited_storage_path?, annotation_json_path?, timestamps, deleted_at?`

The paths are relative to the `local` disk, for example `private/embryos/EMB-2026-0001/Day_1/09-00-00.png`.

Model helpers:
- Relations: `embryoCase`, `annotation`, `annotationVersions`, `observations`
- Accessors: `formatted_file_size`, `trash_hours_remaining`

### `image_annotations` (latest state, one per image)
`id, image_id → embryo_images.id (CASCADE), user_id → users.id (CASCADE), canvas_data (Fabric JSON), canvas_width, canvas_height, version, timestamps`

### `annotation_versions` (history)
`id, annotation_id → image_annotations.id (CASCADE), image_id → embryo_images.id (CASCADE), user_id → users.id (CASCADE), version, canvas_data, edited_storage_path?, notes?, created_at`

### `observations`
`id, case_id → embryo_cases.id (CASCADE), image_id? → embryo_images.id (SET NULL), user_id → users.id (CASCADE), day_number?, title, description, timestamps`

### `activity_logs` (audit trail)
`id, user_id? → users.id (SET NULL), action, case_id? (string code), ip_address?, user_agent?, metadata? (JSON), created_at`

Write to it only through `ActivityLog::record($userId, $action, $caseCode, $metadata)`. That helper strips password, OTP and key fields from `metadata`. Actions in use:

`admin_account_installed, admin_login_failed, backup_created, backup_downloaded, case_created, case_day_added, case_day_deleted, case_metadata_modified, data_exported, embryologist_created, embryologist_step1_failed, embryologist_step2_failed, embryologist_step3_failed, google2fa_failed, google2fa_reset, google2fa_reset_blocked, image_annotated, image_edit_deleted, image_permanently_deleted, image_restored, image_trashed, image_uploaded, login_success, logout, observation_added, observation_deleted, otp_generated, otp_verified, password_reset_completed, special_key_regenerated, special_key_revoked`

### `special_key_history`
`id, user_id → users.id (CASCADE), key_hash, action (generated|regenerated|revoked), created_by → users.id (CASCADE), revoked_at?, created_at`

### `otp_verifications` (email OTP, password reset)
`id, user_id? → users.id (CASCADE), email, otp_hash (bcrypt), purpose, attempts, max_attempts, expires_at, verified_at?, ip_address?, timestamps`

Model helpers: `isExpired()`, `isVerified()`, `hasExceededAttempts()`, `verifyCode($code)`.

### `backup_logs`
`id, user_id? → users.id (SET NULL), filename, file_size, backup_type (full|database|images), status (completed|failed), error_message?, created_at`

### Framework tables
These are Laravel's standard tables: `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `password_reset_tokens`, `migrations`. Sessions, cache and queue all use the database driver.

## Sample data

`php artisan migrate:fresh --seed` runs `EmbryoCaseSampleSeeder`. It creates:
- 1 admin and 2 embryologists, using placeholder credentials
- 2 cases (`EMB-2026-0001`, `EMB-2026-0002`)
- PNG images generated with GD, one of them annotated
- observations
