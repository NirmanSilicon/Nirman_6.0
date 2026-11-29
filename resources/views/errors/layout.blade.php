<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('code') @yield('title') — EMBRYOCASE</title>
    <link rel="stylesheet" href="{{ asset('vendor/bootstrap/bootstrap.min.css') }}">
    <link rel="icon" type="image/svg+xml" href="{{ asset('favicon.svg') }}">
    <link rel="stylesheet" href="{{ asset('css/embryocase.css') }}">
    <style>
        body { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg-off-white); }
        .error-box { max-width: 440px; width: 100%; text-align: center; padding: 40px 32px; background: var(--bg-white); border: 1px solid var(--border-grey); border-radius: 12px; }
        .error-code { font-family: var(--font-mono); font-size: 56px; font-weight: 700; line-height: 1; color: var(--text-black); }
    </style>
</head>
<body>
    <div class="error-box sci-card">
        <div class="text-secondary-label mb-2">EMBRYOCASE &bull; ERROR</div>
        <div class="error-code mb-3">@yield('code')</div>
        <h1 style="font-size: 18px; margin-bottom: 6px;">@yield('title')</h1>
        <p class="text-meta mb-4" style="font-size: 13px;">@yield('message')</p>
        <div class="d-flex gap-2 justify-content-center">
            <a href="{{ url('/') }}" class="btn btn-sci-primary btn-sm px-3">GO TO DASHBOARD</a>
            <a href="javascript:history.back()" class="btn btn-sci-secondary btn-sm px-3">GO BACK</a>
        </div>
    </div>
</body>
</html>
