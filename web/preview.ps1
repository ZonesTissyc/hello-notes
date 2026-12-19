[CmdletBinding()]
param(
    [ValidateRange(1, 65535)]
    [int]$Port = 8000,

    [ValidateNotNullOrEmpty()]
    [string]$BindAddress = '127.0.0.1',

    [switch]$BuildOnly
)

$ErrorActionPreference = 'Stop'

Push-Location -LiteralPath $PSScriptRoot
try {
    $venvPython = Join-Path $PSScriptRoot '.venv/Scripts/python.exe'
    $zensical = Join-Path $PSScriptRoot '.venv/Scripts/zensical.exe'

    if (-not (Test-Path -LiteralPath $venvPython -PathType Leaf)) {
        $python = Get-Command python -CommandType Application -ErrorAction SilentlyContinue |
            Select-Object -First 1
        if (-not $python) {
            throw 'Install Python and make sure python is available on PATH.'
        }

        & $python.Source -m venv .venv
        if ($LASTEXITCODE -ne 0) {
            throw "Virtual environment creation failed (exit code $LASTEXITCODE)."
        }
    }

    if (-not (Test-Path -LiteralPath $zensical -PathType Leaf)) {
        & $venvPython -m pip install -r requirements.txt
        if ($LASTEXITCODE -ne 0) {
            throw "Dependency installation failed (exit code $LASTEXITCODE)."
        }
    }

    if ($BuildOnly) {
        & $zensical build --strict
    } else {
        & $zensical serve --dev-addr "${BindAddress}:$Port"
    }

    if ($LASTEXITCODE -ne 0) {
        throw "Zensical exited with code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}
