# Recipes

Step-by-step patterns for common changes. Check `CONVENTIONS.md` first.

## Add a case-scoped action

1. **Route:** in `routes/web.php`, inside the `embryologist` group:

   ```php
   Route::post('/cases/{caseId}/archive', [EmbryoCaseController::class, 'archive'])->name('cases.archive');
   ```

2. **Controller method:**

   ```php
   public function archive($caseId)
   {
       $case = EmbryoCase::where('case_id', $caseId)->firstOrFail();
       $user = Auth::user();
       if ($user->isEmbryologist() && $case->user_id !== $user->id) {
           abort(403, 'Unauthorized access.');
       }

       $case->update(['status' => 'archived']);
       ActivityLog::record($user->id, 'case_archived', $case->case_id, []);

       return back()->with('status', "Case {$case->case_id} archived.");
   }
   ```

3. **View:** add a form with `@csrf` (plus `@method('DELETE')` or `@method('PUT')` if needed). If the action is destructive, add `onsubmit="return confirm('...')"`.
4. **Test:** add a test to `tests/Feature/EmbryoCaseWorkflowTest.php`. It should cover the happy path and a 403 for another embryologist.
5. **Docs:** add a row to `docs/ROUTES.md`, and to the audit action list in `docs/DATABASE.md` if you added a new action.

## Add an image-scoped action

The same as above, but load the image first and check the owning case:

```php
$image = EmbryoImage::with('embryoCase')->findOrFail($id);
if ($user->isEmbryologist() && $image->embryoCase->user_id !== $user->id) abort(403);
```

Use `EmbryoImage::withTrashed()` if the action must work on images in the trash.

## Add an admin page

1. Add the route inside the `admin` prefix group (`->name('admin.…')`).
2. Add a controller in `app/Http/Controllers/Admin/`. No ownership check is needed, because the middleware already restricts it to admins.
3. Add a view in `resources/views/admin/…` that extends `layouts.app`, and add a nav link in `layouts/app.blade.php` (the admin sub-nav).

## Add a column

1. Create a new migration (`php artisan make:migration add_x_to_embryo_cases --table=embryo_cases`). Don't edit the original create migration.
2. Add the column to the model's `$fillable` (and `$casts` if it needs one).
3. Update validation in `store`/`update`, the form views, `docs/DATABASE.md` and, if it matters for samples, the seeder.

## Work with image files

- New file: `ImageStorageService::storeOriginalImage(...)`.
- Absolute path: `Storage::disk('local')->path($image->storage_path)`.
- Renaming or moving a `Day_N` folder means you must rewrite `storage_path`, `edited_storage_path` and `annotation_json_path` (see `EmbryoCaseController@deleteDay`).

## Add an error page

Create `resources/views/errors/{code}.blade.php`:

```blade
@extends('errors.layout')

@section('code', '410')
@section('title', 'Gone')
@section('message', 'Plain sentence for the user.')
```

Keep `errors/layout.blade.php` free of DB, auth and session calls.

## Before committing

```powershell
php artisan test
vendor/bin/pint app/Path/To/ChangedFile.php
git diff | Select-String -Pattern "password|secret|@gmail"   # make sure no real credentials leaked
```
