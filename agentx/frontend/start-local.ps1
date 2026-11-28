param([switch]$SkipBuild)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:NEXT_TELEMETRY_DISABLED = '1'
if (-not $SkipBuild) {
    if (-not (Test-Path -LiteralPath 'node_modules\next')) {
        & npm.cmd ci --cache .cache/npm --no-audit --no-fund
        if ($LASTEXITCODE) { throw 'Frontend dependency installation failed.' }
    }
    & npm.cmd run build
    if ($LASTEXITCODE) { throw 'Frontend build failed.' }
}
function Test-Frontend {
    try { return (Invoke-WebRequest -Uri 'http://127.0.0.1:18084/api/backend/playground/api/state' -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200 } catch { return $false }
}
if (-not (Test-Frontend)) {
    if (Get-NetTCPConnection -LocalPort 18084 -State Listen -ErrorAction SilentlyContinue) {
        throw 'Port 18084 is already occupied. No existing process was stopped.'
    }
    $logDirectory = Join-Path $PSScriptRoot 'reports'
    New-Item -ItemType Directory -Force -Path $logDirectory | Out-Null
    $nodePath = (Get-Command node).Source
    $server = Start-Process -FilePath $nodePath -ArgumentList @('node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','18084') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDirectory 'server.out.log') -RedirectStandardError (Join-Path $logDirectory 'server.err.log')
    @{id=$server.Id;port=18084;entrypoint='agentx/frontend'} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $logDirectory 'process.json')
    $ready = $false
    for ($attempt = 0; $attempt -lt 25; $attempt++) {
        if (Test-Frontend) { $ready = $true; break }
        if ($server.HasExited) { break }
        Start-Sleep -Milliseconds 400
    }
    if (-not $ready) { throw 'Frontend did not become ready. Check reports/server.err.log and the Python backend on port 18083.' }
}
Write-Output 'Agent-X React playground: http://localhost:18084/playground'
