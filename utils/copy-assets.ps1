#Requires -Version 5.1
<#
.SYNOPSIS
  Copies mobile image assets from data/assets into src/packages/mobile/assets.

.DESCRIPTION
  By default, copies PNG files from:
    <repo>/data/assets
  to:
    <repo>/src/packages/mobile/assets

  The script is idempotent and safe to re-run.

.PARAMETER SourceDir
  Optional override for the source assets directory.

.PARAMETER DestinationDir
  Optional override for the destination assets directory.

.PARAMETER Recurse
  Recursively include PNG files from child folders in SourceDir.

.EXAMPLE
  .\utils\copy-assets.ps1

.EXAMPLE
  .\utils\copy-assets.ps1 -Recurse
#>
param(
    [string]$SourceDir,
    [string]$DestinationDir,
    [switch]$Recurse
)

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

if ([string]::IsNullOrWhiteSpace($SourceDir)) {
    $SourceDir = Join-Path $RepoRoot "data/assets"
}

if ([string]::IsNullOrWhiteSpace($DestinationDir)) {
    $DestinationDir = Join-Path $RepoRoot "src/packages/mobile/assets"
}

if (-not (Test-Path -LiteralPath $SourceDir -PathType Container)) {
    throw "Source directory not found: $SourceDir"
}

if (-not (Test-Path -LiteralPath $DestinationDir -PathType Container)) {
    New-Item -ItemType Directory -Path $DestinationDir -Force | Out-Null
}

Push-Location $RepoRoot
try {
    $placeholderParams = @{
        LiteralPath = $SourceDir
        File = $true
        Filter = "*.png.placeholder"
    }
    if ($Recurse) {
        $placeholderParams.Recurse = $true
    }

    $placeholders = @(Get-ChildItem @placeholderParams)
    $allowedNames = $null
    if ($placeholders.Count -gt 0) {
        $missingFromPlaceholders = @()
        $allowedNames = @{}
        foreach ($placeholder in $placeholders) {
            $expectedFileName = [System.IO.Path]::GetFileNameWithoutExtension($placeholder.Name)
            $allowedNames[$expectedFileName.ToLowerInvariant()] = $true
            $expectedPngPath = [System.IO.Path]::Combine(
                $placeholder.DirectoryName,
                $expectedFileName
            )
            if (-not (Test-Path -LiteralPath $expectedPngPath -PathType Leaf)) {
                $missingFromPlaceholders += $expectedPngPath
            }
        }

        if ($missingFromPlaceholders.Count -gt 0) {
            Write-Warning "Found placeholder files with no matching PNG yet:"
            foreach ($missingPath in ($missingFromPlaceholders | Sort-Object -Unique)) {
                Write-Host "  - $missingPath" -ForegroundColor Yellow
            }
            Write-Host "Placeholders are skipped; add real PNG files, then re-run this script." -ForegroundColor Yellow
        }
    }

    $getChildItemParams = @{
        LiteralPath = $SourceDir
        File = $true
        Filter = "*.png"
    }
    if ($Recurse) {
        $getChildItemParams.Recurse = $true
    }

    $files = @(Get-ChildItem @getChildItemParams)
    if ($null -ne $allowedNames) {
        $pngWithoutPlaceholder = @()
        foreach ($file in $files) {
            if (-not $allowedNames.ContainsKey($file.Name.ToLowerInvariant())) {
                $pngWithoutPlaceholder += $file.FullName
            }
        }
        if ($pngWithoutPlaceholder.Count -gt 0) {
            Write-Warning "Found PNG files without matching *.png.placeholder (will still copy):"
            foreach ($path in ($pngWithoutPlaceholder | Sort-Object -Unique)) {
                Write-Host "  - $path" -ForegroundColor Yellow
            }
        }
    }

    if (-not $files -or $files.Count -eq 0) {
        Write-Host "No PNG files found in '$SourceDir'. Nothing to copy." -ForegroundColor Yellow
        exit 0
    }

    $copied = 0
    foreach ($file in $files) {
        $targetPath = Join-Path $DestinationDir $file.Name
        Copy-Item -LiteralPath $file.FullName -Destination $targetPath -Force
        Write-Host "Copied $($file.Name) -> $targetPath"
        $copied++
    }

    Write-Host "Completed. Copied $copied PNG file(s)." -ForegroundColor Green
} finally {
    Pop-Location
}
