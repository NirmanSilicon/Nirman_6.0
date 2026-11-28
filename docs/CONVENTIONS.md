# Coding Conventions

These are the rules the existing code follows. Match them in new code.

## Controllers and authorization

- There are no Policies or FormRequests. **Authorization and validation are inline** in each action.
- Every case-, image- or observation-scoped action starts with the ownership check:

  ```php
  $case = EmbryoCase::where('case_id', $caseId)->firstOrFail();
  $user = Auth::user();
  if ($user->isEmbryologist() && $case->user_id !== $user->id) {
      abort(403, 'Unauthorized access.');
  }
  ```

  For an image, check `$image->embryoCase->user_id`. Admins skip the check.
- Validation uses `$request->validate([...], [...custom messages])`.
- Redirect back with a flash: `->with('status', '...')` for success, `->with('error', '...')` or `->withErrors([...])` for failure. `layouts/app` renders `status`, `error` and all `$errors`.
- AJAX endpoints (annotation save, upload) check `$request->expectsJson()` and return `{ success, message, ... }`.

## Audit logging

- Every state change calls `ActivityLog::record($userId, 'snake_case_action', $caseCode, [...])`.
- `$caseCode` is the **string** `EMB-…` code, or `null`.
- Don't put secrets in the metadata. The helper strips common keys, but don't rely on that.

## Storage

- Images live on the `local` disk (root `storage/app/private`) under `private/embryos/{CASE}/Day_{N}/`, so on disk they sit in `storage/app/private/private/embryos/`.
- Go through `ImageStorageService` or `Storage::disk('local')`. Get absolute paths with `Storage::disk('local')->path(...)`, never with `storage_path('app/private/embryos')`.
- Never serve images from `public/`. Stream them through `images.serve` after the ownership check.
- **Never modify an original.** An edit writes `HH-MM-SS_E.png` (flattened) and `HH-MM-SS.json` (Fabric vectors), and records rows in `image_annotations` and `annotation_versions`.
- Image deletes are soft deletes with a 24-hour trash. Expired trash is purged lazily (`cases.show`, `images.restore`), so there's no scheduler.

## Views and UI

- Blade with `@extends('layouts.app')` (workspace) or `@extends('layouts.auth')` (login screens).
- Extra assets go in `@yield('styles')` and `@yield('scripts')`. There is no bundler: assets load with `asset('vendor/...')` and `asset('css/embryocase.css')`.
- Strict monochrome palette (white, greys, black). Use the existing classes: `sci-card`, `btn-sci-primary|secondary|subtle`, `badge-sci-*`, `alert-sci-*`, `text-secondary-label`, `text-meta`, `mono`. Nav labels are uppercase. No gradients or colourful SaaS styling.
- Design tokens are CSS variables in `:root` of `public/css/embryocase.css`.
- Destructive buttons use `onsubmit="return confirm(...)"`.

## Comments

- Comment only *why*, never *what*. The codebase was cleaned of comments that restate the code; don't add them back.
- Model and service docblocks describe domain behaviour and are kept.

## Formatting and commits

- PHP style is Laravel Pint (`vendor/bin/pint`). Run it only on files you touch, to keep diffs small.
- Commit messages are one short, lowercase line (`fix backups missing images`).
- Never commit credentials, `.env` files, the SQLite database or the `local-secrets/` folder. The committed seeder and tests use placeholders only.
