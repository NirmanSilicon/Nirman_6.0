# Route Reference

All routes are web routes in `routes/web.php`. There is no API. Every route runs the `web` middleware group, which includes `SecurityHeaders`.

- **Middleware:**
  - `admin` means signed in, active, and `role = admin`.
  - `embryologist` means signed in and active. **Admins pass it too.**
- **`{caseId}`** is the string case code (`EMB-2026-0001`), not the numeric ID.
- **`{id}`** is a numeric primary key.

## Authentication (guest)

| Method | URI | Name | Action | Limit |
|---|---|---|---|---|
| GET | `/` | – | redirects to the right dashboard or to `login` | – |
| GET | `/login` | `login` | `Auth\EmbryologistAuthController@showLoginForm` | – |
| POST | `/login` | `login.embryologist.submit` | `…@submitCredentials` (`step` = 1, 2 or 3) | 20/min |
| GET | `/login/reset` | `login.reset` | `…@resetLogin` (clears wizard state) | – |
| GET | `/login/admin` | `admin.login` | `Auth\AdminAuthController@showLoginForm` | – |
| POST | `/login/admin` | `admin.login.submit` | `…@submitCredentials` (email only) | 10/min |
| GET | `/login/otp-verify` | `auth.otp.show` | `Auth\OtpController@showVerifyForm` (needs `pending_auth`) | – |
| POST | `/login/otp-verify` | `auth.otp.verify` | `…@verifyOtp` (6-digit TOTP) | 6/min |
| POST | `/login/otp-resend` | `auth.otp.resend` | `…@resendOtp` (new secret, before enrolment only) | 3/min |
| POST | `/logout` | `logout` | `Auth\AdminAuthController@logout` | – |
| GET | `/forgot-password` | `password.request` | `Auth\ForgotPasswordController@showRequestForm` | – |
| POST | `/forgot-password` | `password.email` | `…@sendResetOtp` (always claims success) | 3/min |
| GET | `/password-reset/verify` | `password.verify.show` | `…@showVerifyForm` | – |
| POST | `/password-reset/verify` | `password.verify.submit` | `…@verifyResetOtp` | 6/min |
| GET | `/password-reset/new` | `password.reset.new.show` | `…@showNewPasswordForm` | – |
| POST | `/password-reset/new` | `password.reset.new.submit` | `…@updatePassword` | – |

## Embryologist workspace (`embryologist` middleware)

| Method | URI | Name | Action |
|---|---|---|---|
| GET | `/dashboard` | `embryologist.dashboard` | `EmbryologistDashboardController@index` |
| GET | `/my-activity` | `embryologist.activity` | `EmbryologistDashboardController@activity` |
| GET | `/cases` | `cases.index` | `EmbryoCaseController@index` (`search`, `status` filters, 15 per page) |
| GET | `/cases/create` | `cases.create` | `EmbryoCaseController@create` |
| POST | `/cases` | `cases.store` | `EmbryoCaseController@store` (creates Day_1–Day_6 folders) |
| GET | `/cases/{caseId}` | `cases.show` | `EmbryoCaseController@show` (`view=folder\|timeline`, `day=N`; purges expired trash) |
| GET | `/cases/{caseId}/edit` | `cases.edit` | `EmbryoCaseController@edit` |
| PUT | `/cases/{caseId}` | `cases.update` | `EmbryoCaseController@update` |
| POST | `/cases/{caseId}/add-day` | `cases.add-day` | `EmbryoCaseController@addDay` |
| DELETE | `/cases/{caseId}/delete-day` | `cases.delete-day` | `EmbryoCaseController@deleteDay` (`day_number`) |
| GET | `/cases/{caseId}/export` | `cases.export` | `EmbryoCaseController@export` (ZIP download) |
| GET | `/cases/{caseId}/compare` | `cases.compare` | `ImageComparisonController@compare` (`image_a`, `type_a`, `image_b`, `type_b`) |
| POST | `/cases/{caseId}/images/upload` | `cases.images.upload` | `EmbryoImageController@upload` (`images[]`, `day_number`, `capture_time`) |
| POST | `/cases/{caseId}/observations` | `cases.observations.store` | `ObservationController@store` |
| DELETE | `/observations/{id}` | `observations.destroy` | `ObservationController@destroy` |
| GET | `/images/{id}/serve` | `images.serve` | `EmbryoImageController@serve` (`type=edited` for `_E.png`) |
| GET | `/images/{id}/view` | `images.view` | `EmbryoImageController@view` (`mode=original\|edited`) |
| GET | `/images/{id}/editor` | `images.editor` | `EmbryoImageController@editor` |
| POST | `/images/{id}/annotations` | `images.annotations.save` | `EmbryoImageController@saveAnnotation` (JSON, `X-CSRF-TOKEN`) |
| DELETE | `/images/{id}` | `images.destroy` | `EmbryoImageController@destroy` (soft delete, 24 h trash) |
| POST | `/images/{id}/restore` | `images.restore` | `EmbryoImageController@restore` |
| DELETE | `/images/{id}/force` | `images.force-delete` | `EmbryoImageController@forceDelete` |
| DELETE | `/images/{id}/edit` | `images.destroy-edit` | `EmbryoImageController@destroyEdit` (removes the edit, keeps the original) |

## Admin console (`admin` middleware, `/admin` prefix)

| Method | URI | Name | Action |
|---|---|---|---|
| GET | `/admin/dashboard` | `admin.dashboard` | `Admin\AdminDashboardController@index` |
| GET | `/admin/cases` | `admin.cases.index` | `EmbryoCaseController@index` (admin view, all cases) |
| GET | `/admin/embryologists` | `admin.embryologists.index` | `Admin\EmbryologistManagementController@index` |
| GET | `/admin/embryologists/create` | `admin.embryologists.create` | `…@create` |
| POST | `/admin/embryologists` | `admin.embryologists.store` | `…@store` (shows the generated key once) |
| GET | `/admin/embryologists/{id}` | `admin.embryologists.show` | `…@show` |
| POST | `/admin/embryologists/{id}/status` | `admin.embryologists.status` | `…@updateStatus` (`active\|inactive\|suspended`) |
| POST | `/admin/embryologists/{id}/regenerate-key` | `admin.embryologists.regenerate-key` | `…@regenerateKey` |
| POST | `/admin/embryologists/{id}/revoke-key` | `admin.embryologists.revoke-key` | `…@revokeKey` |
| POST | `/admin/embryologists/{id}/reset-2fa` | `admin.embryologists.reset-2fa` | `…@resetGoogle2FA` |
| GET | `/admin/activity-logs` | `admin.activity.index` | `Admin\ActivityLogController@index` (filters, 25 per page) |
| GET | `/admin/backups` | `admin.backups.index` | `Admin\BackupController@index` |
| POST | `/admin/backups` | `admin.backups.create` | `…@createBackup` (`backup_type` = `full\|database\|images`) |
| GET | `/admin/backups/{id}/download` | `admin.backups.download` | `…@download` |

## Other

- `GET /up` is Laravel's health check.

To see the live route list, run `php artisan route:list --except-vendor`.
