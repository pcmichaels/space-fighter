#Requires -Version 5.1
<#
.SYNOPSIS
  Builds the Space Fighter web client Docker image (full npm install + production build) and runs it with nginx.

.DESCRIPTION
  Build context is the repository root. The image contains no host node_modules; dependencies are installed
  inside the container via npm ci (Dockerfile sets higher npm fetch retries/timeouts for flaky networks).

  If `npm ci` still fails with ECONNRESET, retry the build, check VPN/proxy/DNS, or run `docker build` when the
  registry is reachable.

  Chooses a free host port starting at -Port (default 8080), then opens your default browser to that URL once
  nginx responds (unless -NoBrowser).

.PARAMETER Port
  Preferred host port mapped to container port 80 (default 8080). If that port is already in use, the script
  scans upward until it finds a free port and warns you.

.PARAMETER ImageName
  Docker image tag to build and run.

.PARAMETER NoCache
  Passes --no-cache to docker build.

.PARAMETER NoBrowser
  Do not launch the default browser automatically.

.EXAMPLE
  .\utils\run-docker.ps1
  .\utils\run-docker.ps1 -Port 3000 -NoCache
  .\utils\run-docker.ps1 -NoBrowser
#>
param(
    [int]$Port = 8080,
    [string]$ImageName = "space-fighter-web:local",
    [switch]$NoCache,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

function Test-LocalPortAvailable {
    param([int]$Port)
    try {
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
        $listener.Start()
        $listener.Stop()
        return $true
    } catch {
        return $false
    }
}

function Resolve-HostPort {
    param([int]$Preferred)
    $max = [Math]::Min($Preferred + 128, 65535)
    for ($p = $Preferred; $p -le $max; $p++) {
        if (Test-LocalPortAvailable -Port $p) {
            return $p
        }
    }
    throw "No free TCP port found between $Preferred and $max (inclusive). Close another app or pick a different -Port."
}

$docker = Get-Command docker -ErrorAction SilentlyContinue
if (-not $docker) {
    Write-Error "Docker CLI not found. Install Docker Desktop (Windows) or add docker.exe to PATH."
}

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Dockerfile = Join-Path $RepoRoot "Dockerfile"

if (-not (Test-Path -LiteralPath $Dockerfile)) {
    Write-Error "Dockerfile not found at: $Dockerfile"
}

Push-Location $RepoRoot
try {
    $buildArgs = @("build", "-f", $Dockerfile, "-t", $ImageName, $RepoRoot)
    if ($NoCache) {
        $buildArgs = @("build", "--no-cache", "-f", $Dockerfile, "-t", $ImageName, $RepoRoot)
    }

    Write-Host "Building image '$ImageName' (context: $RepoRoot)..." -ForegroundColor Cyan
    & docker @buildArgs
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }

    $hostPort = Resolve-HostPort -Preferred $Port
    if ($hostPort -ne $Port) {
        Write-Warning "Port $Port is already in use. Using port $hostPort instead."
    }

    $baseUrl = "http://localhost:$hostPort/"
    $browserJob = $null
    if (-not $NoBrowser) {
        Write-Host "Will open your default browser to $baseUrl when the server is ready..." -ForegroundColor DarkGray
        $browserJob = Start-Job -ScriptBlock {
            param($Url)
            $deadline = (Get-Date).AddSeconds(60)
            $ready = $false
            while ((Get-Date) -lt $deadline) {
                try {
                    Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2 -MaximumRedirection 5 | Out-Null
                    $ready = $true
                    break
                } catch {
                    Start-Sleep -Milliseconds 350
                }
            }
            if (-not $ready) {
                Write-Warning "Server did not respond in time; opening $Url anyway (try refresh if the page is empty)."
            }
            Start-Process $Url
        } -ArgumentList $baseUrl
    }

    Write-Host "Starting container on $baseUrl (Ctrl+C to stop)..." -ForegroundColor Green
    docker run --rm -p "${hostPort}:80" $ImageName
    $runExit = $LASTEXITCODE

    if ($browserJob) {
        # Let the background job finish polling / opening the browser before the script exits (otherwise the job may be terminated).
        $null = Wait-Job $browserJob -Timeout 120
        Receive-Job $browserJob -ErrorAction SilentlyContinue | ForEach-Object { Write-Host $_ }
        Remove-Job $browserJob -Force -ErrorAction SilentlyContinue
    }

    exit $runExit
} finally {
    Pop-Location
}
