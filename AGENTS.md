# AGENTS.md

This is the entry point for coding agents working on **EmbryoCase**. Read this file first, then open the reference doc for the area you're changing.

## What this is

EmbryoCase is a Laravel 13 / PHP 8.3+ web app for IVF embryology labs:
- Embryologists create one case per embryo, upload day-by-day microscopy images (Day 1–6+), annotate them non-destructively with Fabric.js, compare them side by side, and record observations.
- An admin manages accounts, audits activity and runs backups.

It's server-rendered Blade with Bootstrap 5 and Fabric.js (both vendored in `public/vendor/`) plus vanilla JS. There is no SPA and no front-end build for the real UI.

## Reference docs

| Doc | Read it when |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | you need the overall design, the request lifecycle or the storage pipeline |
| [docs/ROUTES.md](docs/ROUTES.md) | you're adding, changing or calling a route |
| [docs/DATABASE.md](docs/DATABASE.md) | you're touching models, migrations or audit actions |
| [docs/CONVENTIONS.md](docs/CONVENTIONS.md) | always, before writing code |
| [docs/SECURITY.md](docs/SECURITY.md) | you're touching login, 2FA, rate limits, headers or credentials |
| [docs/TESTING.md](docs/TESTING.md) | you're writing or running tests |
| [docs/RECIPES.md](docs/RECIPES.md) | you need a step-by-step pattern (new action, admin page, column, error page) |

## Setup

```sh
php -v && composer -V          # PHP 8.3+ and Composer 2 required
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed     # SQLite at database/database.sqlite, sample users + 2 cases
php artisan serve --port=8000
php artisan test               # 24 tests
```

On Windows without PHP, install it with `https://php.new/install/windows/8.5`. If a portable PHP is in `tools/php`, the `.\artisan.cmd`, `.\php.cmd` and `serve.cmd` wrappers use it.

## Rules that matter most

1. **Two kinds of `case_id`.**
   - URLs use the string code (`EMB-2026-0001`): look it up with `EmbryoCase::where('case_id', $caseId)`.
   - The foreign keys on images and observations hold the numeric `embryo_cases.id`.
2. **Inline authorization.** Every case, image and observation action checks `$user->isEmbryologist() && $case->user_id !== $user->id` → `abort(403)`. There are no Policies.
3. **Audit every change** with `ActivityLog::record(...)`.
4. **Images are private.** They live on the `local` disk under `private/embryos/...` and are streamed through `images.serve`. Originals are never modified.
5. **Monochrome UI only.** Use the existing `sci-*` and `btn-sci-*` classes.
6. **No credentials in commits.** Use the placeholders listed in `docs/SECURITY.md`.
7. **Comments explain *why*, not *what*.**
8. **Keep docs in sync.** When you change a route, table, convention or security behaviour, update the matching file in `docs/` in the same change.
