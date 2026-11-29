[CmdletBinding()]
param(
    [switch]$BackendOnly,
    [switch]$DashboardOnly,
    [int]$BackendPortOverride = 0,
    [int]$DashboardPortOverride = 0
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$runtimeDir = Join-Path $root 'runtime'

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

function Get-ProcessRow([int]$processId) {
    return Get-CimInstance Win32_Process -Filter "ProcessId=$processId" -ErrorAction SilentlyContinue
}

function Get-CommandLine([int]$processId) {
    $process = Get-ProcessRow $processId
    if (-not $process) { return $null }
    return $process.CommandLine
}

function Get-DescendantIds([int]$rootId) {
    $result = @()
    $queue = New-Object 'System.Collections.Generic.Queue[int]'
    $queue.Enqueue($rootId)
    while ($queue.Count -gt 0) {
        $current = $queue.Dequeue()
        $children = Get-CimInstance Win32_Process -Filter "ParentProcessId=$current" -ErrorAction SilentlyContinue
        foreach ($child in $children) {
            $childId = [int]$child.ProcessId
            if ($result -notcontains $childId) {
                $result += $childId
                $queue.Enqueue($childId)
            }
        }
    }
    return $result
}

function Test-BackendProcess([int]$processId) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if (-not $process -or $process.ProcessName -notmatch 'python') {
        return $false
    }
    $commandLine = Get-CommandLine $processId
    return $commandLine -and
        $commandLine -match 'uvicorn' -and
        $commandLine -match 'backend\.app\.main:app'
}

function Test-DashboardProcess([int]$processId, [int]$port) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if (-not $process -or $process.ProcessName -notmatch 'node') {
        return $false
    }
    $commandLine = Get-CommandLine $processId
    return $commandLine -and
        $commandLine -match 'vite' -and
        $commandLine -match "--port\s+$port"
}

function Test-ServiceHelper([int]$processId) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if (-not $process) { return $false }
    if ($process.ProcessName -match '^(conhost|esbuild)$') { return $true }
    $commandLine = Get-CommandLine $processId
    return $commandLine -match 'esbuild.*--service'
}

function Wait-ProcessTreeStopped([int[]]$processIds, [int]$port) {
    for ($index = 0; $index -lt 40; $index += 1) {
        $remaining = @($processIds | Where-Object {
            Get-Process -Id $_ -ErrorAction SilentlyContinue
        })
        $portOwner = Get-PortOwner $port
        if ($remaining.Count -eq 0 -and -not $portOwner) { return }
        Start-Sleep -Milliseconds 250
    }
    throw "The stopped process tree or port $port did not finish stopping in time"
}

function Stop-ManagedProcess(
    [string]$name,
    [int]$port,
    [string]$pidFile,
    [scriptblock]$ownershipCheck
) {
    $rawCandidates = @()
    if (Test-Path $pidFile) {
        $pidText = (Get-Content $pidFile -Raw).Trim()
        $parsedPid = 0
        if ([int]::TryParse($pidText, [ref]$parsedPid) -and
            (Get-Process -Id $parsedPid -ErrorAction SilentlyContinue)) {
            $rawCandidates += $parsedPid
        }
    }
    $portOwner = Get-PortOwner $port
    if ($portOwner) {
        $rawCandidates += [int]$portOwner.OwningProcess
    }

    # Keep only top-level roots so a listener spawned by a launcher is stopped
    # once, together with its parent, rather than as two separate roots.
    $rootIds = @()
    foreach ($candidateId in $rawCandidates) {
        $isDescendant = $false
        foreach ($rootId in $rootIds) {
            if ((Get-DescendantIds $rootId) -contains $candidateId) {
                $isDescendant = $true
                break
            }
        }
        if (-not $isDescendant -and $rootIds -notcontains $candidateId) {
            $rootIds += $candidateId
        }
    }

    $stopped = $false
    $recognizedIds = @()
    $treeIds = @()
    foreach ($rootId in $rootIds) {
        $rootTreeIds = @($rootId) + @(Get-DescendantIds $rootId)
        $treeIds += $rootTreeIds
        $rootRecognizedIds = @($rootTreeIds | Where-Object {
            [bool](& $ownershipCheck $_ $port)
        })
        if ($rootRecognizedIds.Count -eq 0) {
            Write-Warning "$name PIDs $($rootTreeIds -join ', ') were not recognized as SAHYOG processes; leaving them running."
            continue
        }
        $recognizedIds += $rootRecognizedIds
        Write-Host "Stopping $name recognized PIDs $($rootRecognizedIds -join ', ')."
        for ($index = $rootRecognizedIds.Count - 1; $index -ge 0; $index -= 1) {
            $candidateId = [int]$rootRecognizedIds[$index]
            if (-not (Get-Process -Id $candidateId -ErrorAction SilentlyContinue)) {
                continue
            }
            try {
                Stop-Process -Id $candidateId -ErrorAction Stop
            } catch {
                # A venv launcher can exit as soon as its child is stopped.
                if (Get-Process -Id $candidateId -ErrorAction SilentlyContinue) {
                    throw
                }
            }
        }
        $stopped = $true
    }

    if ($stopped) {
        # Vite and the venv launcher can leave helper processes behind. Only
        # clean helpers that were descendants of a recognized service process.
        foreach ($candidateId in ($treeIds | Sort-Object -Unique)) {
            if ((Get-Process -Id $candidateId -ErrorAction SilentlyContinue) -and
                (Test-ServiceHelper $candidateId)) {
                try {
                    Stop-Process -Id $candidateId -ErrorAction Stop
                } catch {
                    Write-Warning "Could not stop helper PID $candidateId : $($_.Exception.Message)"
                }
            }
        }
        Wait-ProcessTreeStopped $recognizedIds $port
    }

    if (Test-Path $pidFile) {
        Remove-Item $pidFile -Force
    }
    if (-not $stopped) {
        $remainingOwner = Get-PortOwner $port
        if ($remainingOwner) {
            throw "$name could not be stopped safely because port $port is still occupied by PID $($remainingOwner.OwningProcess)."
        }
        Write-Host "$name was already stopped."
        return
    }
    Write-Host "$name stopped; port $port is free."
}

Import-LocalEnv

$backendPort = Get-ConfiguredPort $BackendPortOverride 'SAHYOG_BACKEND_PORT' 8000
$dashboardPort = Get-ConfiguredPort $DashboardPortOverride 'SAHYOG_DASHBOARD_PORT' 5000

if (-not $BackendOnly) {
    Stop-ManagedProcess 'SAHYOG dashboard' $dashboardPort `
        (Join-Path $runtimeDir 'dashboard.pid') `
        { param([int]$processId, [int]$port) Test-DashboardProcess $processId $port }
}

if (-not $DashboardOnly) {
    Stop-ManagedProcess 'SAHYOG backend' $backendPort `
        (Join-Path $runtimeDir 'backend.pid') `
        { param([int]$processId, [int]$port) Test-BackendProcess $processId }
}

Write-Host 'SAHYOG shutdown check complete.'
