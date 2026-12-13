param(
    [string]$Python = $(if ($env:ITHEURASIA_PYTHON) { $env:ITHEURASIA_PYTHON } else { 'python' }),
    [int]$Port = 3430
)
$ErrorActionPreference = 'Stop'
if (-not $env:ITHEURASIA_DEMO_DB_PATH) {
    $env:ITHEURASIA_DEMO_DB_PATH = Join-Path $PSScriptRoot '../data/itheurasia-demo.sqlite'
}
$env:ITHEURASIA_DEMO_DB_PATH = [IO.Path]::GetFullPath($env:ITHEURASIA_DEMO_DB_PATH)
$previousPythonPath = $env:PYTHONPATH
Push-Location $PSScriptRoot
try {
    foreach ($candidate in @('.deps', '../work-catalog/.deps')) {
        if (Test-Path -LiteralPath $candidate) {
            $paths = @((Resolve-Path -LiteralPath $candidate).Path, $previousPythonPath) | Where-Object { $_ }
            $env:PYTHONPATH = $paths -join [IO.Path]::PathSeparator
            break
        }
    }
    & $Python -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw 'Project catalogue migrations failed' }
    & $Python -m uvicorn main:app --host 127.0.0.1 --port $Port
    if ($LASTEXITCODE -ne 0) { throw 'Project catalogue failed to start' }
} finally {
    $env:PYTHONPATH = $previousPythonPath
    Pop-Location
}
