$ErrorActionPreference = 'Stop'
$node = Join-Path $PSScriptRoot 'local-runtime/node_modules/node/bin/node.exe'
$project = Join-Path $PSScriptRoot 'itheurasia-demo'
$standalone = Join-Path $project '.next/standalone'
if (!(Test-Path -LiteralPath (Join-Path $standalone 'server.js'))) { throw 'Demo is not built' }
if (Get-NetTCPConnection -LocalPort 3411 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 3411 is in use' }
$static = Join-Path $standalone '.next/static'
$public = Join-Path $standalone 'public'
New-Item -ItemType Directory -Force -Path $static, $public | Out-Null
Copy-Item -Path (Join-Path $project '.next/static/*') -Destination $static -Recurse -Force
Copy-Item -Path (Join-Path $project 'public/*') -Destination $public -Recurse -Force
$env:HOSTNAME = '127.0.0.1'
$env:PORT = '3411'
$env:NODE_ENV = 'production'
$env:ITHEURASIA_SERVER_DEMO = '1'
if (-not $env:ITHEURASIA_DEMO_DB_PATH) { $env:ITHEURASIA_DEMO_DB_PATH = Join-Path $PSScriptRoot 'data/itheurasia-demo.sqlite' }
$env:NEXT_TELEMETRY_DISABLED = '1'
$process = Start-Process -FilePath $node -ArgumentList 'server.js' -WorkingDirectory $standalone -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $PSScriptRoot 'itheurasia-demo.stdout.log') -RedirectStandardError (Join-Path $PSScriptRoot 'itheurasia-demo.stderr.log')
Set-Content -LiteralPath (Join-Path $PSScriptRoot 'itheurasia-demo.pid') -Value $process.Id
$url = 'http://127.0.0.1:3411/itheurasia-demo/login'
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    try {
        $response = Invoke-WebRequest -Uri $url -TimeoutSec 2 -Headers @{ 'Accept-Language' = 'ru' }
        if ($response.StatusCode -eq 200) { Write-Output $url; return }
    } catch { if ($process.HasExited) { break } }
    Start-Sleep -Milliseconds 250
}
throw 'Demo did not become ready'
