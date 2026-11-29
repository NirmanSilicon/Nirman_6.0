# Testing Guide

## Running

```powershell
php artisan test                                   # full suite
php artisan test --filter=EmbryoCaseWorkflowTest   # one class
php artisan test --filter=test_delete_day          # one test (name match)
```

With the portable PHP in `tools/php`, use `.\artisan.cmd test` instead.

## Environment

`phpunit.xml` runs tests against:
- SQLite `:memory:`
- the array cache, session and mail drivers
- the sync queue

`EmbryoCaseWorkflowTest` uses `RefreshDatabase` and calls `Storage::fake('local')` in `setUp()`, so nothing touches the real database or `storage/`.

## Writing tests

- Create users inline with `User::create([...])`. Use the placeholder credentials only (see `SECURITY.md`).
- Sign in directly with `$this->actingAs($user)`, skipping the login flow.
- For the TOTP screen, seed the session yourself:

  ```php
  $this->withSession(['pending_auth' => ['user_id' => $u->id, 'email' => $u->email, 'role' => $u->role]])
       ->post(route('auth.otp.verify'), ['otp' => app(Google2FAService::class)->getCurrentOtp($secret)]);
  ```

- To get a known secret, set `'google2fa_secret' => 'JBSWY3DPEHPK3PXP', 'google2fa_enabled' => true` on the user.
- For images, write files with `Storage::disk('local')->putFileAs("private/embryos/{$case->case_id}/Day_N", UploadedFile::fake()->image('09-00-00.png'), '09-00-00.png')`, then create the matching `EmbryoImage` row.
- Test that validation errors render with `->from(route(...))->post(...)`, then `$this->get(...)->assertSee('message')`.

## Pitfalls

- **Rate limits:** the auth POST routes are throttled (`throttle:6,1` on TOTP verify). A test that posts more than the limit in one test method gets 429. That is intentional, and `test_authenticator_code_attempts_are_rate_limited` relies on it.
- **Backups** are written to the real `storage/app/backups` (not the fake disk). Delete the ZIP at the end of the test, as `test_images_backup_includes_stored_embryo_images` does.
- **Legacy login:** `test_embryologist_login_requires_all_four_credentials` exercises the old all-in-one POST. The `password` field in its payloads is ignored by the app.
- Error views (`resources/views/errors/*`) render for 403/404 even with `APP_DEBUG=true`, so you can assert on their text.

## Manual smoke test

1. `php artisan migrate:fresh --seed`, then `php artisan serve`.
2. Admin: `/login/admin` with `admin@example.com`. In debug mode the current code is printed on the OTP page.
3. Embryologist: `/login` with `Demo Embryologist`, then `DEMO-KEY-0001`, then `embryologist@example.com`.
4. Open a seeded case, upload an image, annotate it, compare it, add an observation, then delete and restore the image.
