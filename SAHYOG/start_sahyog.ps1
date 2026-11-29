[CmdletBinding()]
param(
    [switch]$SkipMigrations,
    [switch]$SkipDashboard,
    [int]$BackendPortOverride = 0,
    [int]$DashboardPortOverride = 0
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$runtimeDir = Join-Path $root 'runtime'
$logDir = Join-Path $runtimeDir 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Import-LocalEnv {
    $envFile = Join-Path $root '.env'
    if (-not (Test-Path $envFile)) {
        return
    }
    foreach ($line in Get-Content $envFile) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
            $key = $Matches[1]
            $value = $Matches[2].Trim()
            if ($value.Length -ge 2 -and
                (($value.StartsWith('"') -and $value.EndsWith('"')) -or
                 ($value.StartsWith("'") -and $value.EndsWith("'")))) {
                $value = $value.Substring(1, $value.Length - 2)
            }
            if (-not [Environment]::GetEnvironmentVariable($key, 'Process')) {
                [Environment]::SetEnvironmentVariable($key, $value, 'Process')
            }
        }
    }
}

function Get-ConfiguredPort([int]$override, [string]$name, [int]$default) {
    if ($override -gt 0) { return $override }
    $configured = [Environment]::GetEnvironmentVariable($name, 'Process')
    $parsed = 0
    if ($configured -and [int]::TryParse($configured, [ref]$parsed)) { return $parsed }
    return $default
}

function Get-PortOwner([int]$port) {
    return Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        Select-Object -First 1
}

function Test-HttpOk([string]$url) {
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3
        return [int]$response.StatusCode -ge 200 -and [int]$response.StatusCode -lt 300
    } catch {
        return $false
    }
}

function Test-BackendHealthy([int]$port) {
    try {
        $response = Invoke-RestMethod -Uri "http://127.0.0.1:$port/health" -TimeoutSec 3
        return $response.status -eq 'ok' -and $response.service -eq 'sahyog-backend'
    } catch {
        return $false
    }
}

function Wait-Http([string]$url, [int]$attempts, [System.Diagnostics.Process]$process) {
    for ($index = 0; $index -lt $attempts; $index += 1) {
        if (Test-HttpOk $url) { return }
        if ($process -and $process.HasExited) {
            throw "Process exited before $url became available (exit $($process.ExitCode))."
        }
        Start-Sleep -Milliseconds 500
    }
    throw "Timed out waiting for $url"
}

Import-LocalEnv

$backendPort = Get-ConfiguredPort $BackendPortOverride 'SAHYOG_BACKEND_PORT' 8000
$dashboardPort = Get-ConfiguredPort $DashboardPortOverride 'SAHYOG_DASHBOARD_PORT' 5000
$backendUrl = "http://127.0.0.1:$backendPort"
$dashboardUrl = "http://localhost:$dashboardPort"

# The dashboard origin must be explicitly allowed by the backend CORS policy.
$dashboardOrigin = "http://localhost:$dashboardPort"
$origins = [Environment]::GetEnvironmentVariable('SAHYOG_CORS_ALLOWED_ORIGINS', 'Process')
if (-not $origins) { $origins = 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173' }
if ($origins -notlike "*$dashboardOrigin*") {
    $origins = "$origins,$dashboardOrigin"
}
[Environment]::SetEnvironmentVariable('SAHYOG_CORS_ALLOWED_ORIGINS', $origins, 'Process')
if (-not [Environment]::GetEnvironmentVariable('VITE_API_BASE_URL', 'Process')) {
    [Environment]::SetEnvironmentVariable('VITE_API_BASE_URL', "http://localhost:$backendPort/api/v1", 'Process')
}

$backendOwner = Get-PortOwner $backendPort
if ($backendOwner) {
    if (-not (Test-BackendHealthy $backendPort)) {
        throw "Port $backendPort is occupied by a non-SAHYOG listener (PID $($backendOwner.OwningProcess))."
    }
    Write-Host "SAHYOG backend already healthy at $backendUrl/health; not starting a duplicate."
} else {
    $python = [Environment]::GetEnvironmentVariable('SAHYOG_PYTHON', 'Process')
    if (-not $python) { $python = Join-Path $root 'backend\.venv\Scripts\python.exe' }
    if (-not (Test-Path $python)) {
        $pythonCommand = Get-Command python -ErrorAction Stop
        $python = $pythonCommand.Source
    }

    if (-not $SkipMigrations) {
        # Alembic writes routine INFO logs to stderr. Capture both streams so a
        # successful upgrade stays quiet and a failed upgrade prints its diagnostics.
        $migrationOut = Join-Path $logDir 'alembic.out.log'
        $migrationErr = Join-Path $logDir 'alembic.err.log'
        $migrationProcess = Start-Process -FilePath $python `
            -ArgumentList @('-m', 'alembic', '-c', 'alembic.ini', 'upgrade', 'head') `
            -WorkingDirectory (Join-Path $root 'backend') `
            -NoNewWindow -Wait -PassThru `
            -RedirectStandardOutput $migrationOut `
            -RedirectStandardError $migrationErr
        if ($migrationProcess.ExitCode -ne 0) {
            Get-Content -LiteralPath $migrationOut -ErrorAction SilentlyContinue
            Get-Content -LiteralPath $migrationErr -ErrorAction SilentlyContinue
            throw "Alembic migration failed with exit $($migrationProcess.ExitCode)"
        }
        Write-Host 'SAHYOG database migrations applied (head: 25c1af2fe01c).'
    }

    $backendArgs = @('-m', 'uvicorn', 'backend.app.main:app', '--host', '127.0.0.1', '--port', "$backendPort")
    $backendProcess = Start-Process -FilePath $python -ArgumentList $backendArgs -WorkingDirectory $root -PassThru `
        -RedirectStandardOutput (Join-Path $logDir 'backend.out.log') `
        -RedirectStandardError (Join-Path $logDir 'backend.err.log')
    $backendProcess.Id | Set-Content -Path (Join-Path $runtimeDir 'backend.pid') -NoNewline
    Wait-Http "$backendUrl/health" 40 $backendProcess
    Write-Host "SAHYOG backend started at $backendUrl (PID $($backendProcess.Id))."
}

if ($SkipDashboard) {
    Write-Host 'Dashboard startup skipped by request.'
    exit 0
}

$dashboardOwner = Get-PortOwner $dashboardPort
if ($dashboardOwner) {
    if (-not (Test-HttpOk $dashboardUrl)) {
        throw "Port $dashboardPort is occupied by an unhealthy listener (PID $($dashboardOwner.OwningProcess))."
    }
    Write-Host "Dashboard already healthy at $dashboardUrl; not starting a duplicate."
} else {
    $vite = Join-Path $root 'dashboard\node_modules\vite\bin\vite.js'
    if (-not (Test-Path $vite)) {
        throw "Dashboard dependencies are missing. Run 'npm ci' in $(Join-Path $root 'dashboard') first."
    }
    $node = [Environment]::GetEnvironmentVariable('SAHYOG_NODE', 'Process')
    if (-not $node) { $node = (Get-Command node -ErrorAction Stop).Source }
    $dashboardArgs = @($vite, '--host', 'localhost', '--port', "$dashboardPort", '--strictPort')
    $dashboardProcess = Start-Process -FilePath $node -ArgumentList $dashboardArgs `
        -WorkingDirectory (Join-Path $root 'dashboard') -PassThru `
        -RedirectStandardOutput (Join-Path $logDir 'dashboard.out.log') `
        -RedirectStandardError (Join-Path $logDir 'dashboard.err.log')
    $dashboardProcess.Id | Set-Content -Path (Join-Path $runtimeDir 'dashboard.pid') -NoNewline
    Wait-Http $dashboardUrl 40 $dashboardProcess
    Write-Host "SAHYOG dashboard started at $dashboardUrl (PID $($dashboardProcess.Id))."
}

Write-Host "Backend: $backendUrl/docs"
Write-Host "Dashboard: $dashboardUrl"
