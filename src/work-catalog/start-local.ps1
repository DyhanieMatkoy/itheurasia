param([string]$Python = 'python')
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (Test-Path '.deps') {
        $env:PYTHONPATH = (Resolve-Path '.deps').Path
    }
    & $Python -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw 'Work catalogue migrations failed' }
    & $Python -m uvicorn main:app --host 127.0.0.1 --port 3420
    if ($LASTEXITCODE -ne 0) { throw 'Work catalogue failed to start' }
} finally { Pop-Location }
