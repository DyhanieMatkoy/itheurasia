$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot 'itheurasia-local'
$node = Join-Path $PSScriptRoot 'local-runtime/node_modules/node/bin/node.exe'
$standalone = Join-Path $project '.next/standalone'
$server = Join-Path $standalone 'server.js'
$port = 3410
$origin = "http://127.0.0.1:$port"
$url = "$origin/itheurasia"

if (!(Test-Path -LiteralPath $server)) { throw "Standalone build not found: $server" }
if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    throw "Port $port is already in use"
}

$static = Join-Path $standalone '.next/static'
$public = Join-Path $standalone 'public'
New-Item -ItemType Directory -Force -Path $static, $public | Out-Null
Copy-Item -Path (Join-Path $project '.next/static/*') -Destination $static -Recurse -Force
Copy-Item -Path (Join-Path $project 'public/*') -Destination $public -Recurse -Force

$env:NODE_ENV = 'production'
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:HOSTNAME = '127.0.0.1'
$env:PORT = "$port"
$env:PILOT_DB_PATH = Join-Path $project 'data/pilot-local.sqlite'
$env:PILOT_PUBLIC_ORIGIN = $origin
$env:PILOT_INVITE_CODE = 'local-pilot'
$env:PILOT_OPERATOR_PASSWORD = 'local-operator'
$env:SMTP_USER = ''
$env:SMTP_PASS = ''
$env:SMTP_TO = ''
$mailSettings = Join-Path $PSScriptRoot 'secrets/itheurasia-smtp.dpapi'
if (Test-Path -LiteralPath $mailSettings) {
    $secure = (Get-Content -Raw -LiteralPath $mailSettings).Trim() | ConvertTo-SecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $smtp = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) | ConvertFrom-Json
        foreach ($name in @('SMTP_USER', 'SMTP_PASS', 'SMTP_TO', 'SMTP_HOST', 'SMTP_PORT')) {
            if ($smtp.PSObject.Properties.Name -contains $name) {
                [Environment]::SetEnvironmentVariable($name, [string]$smtp.$name, 'Process')
            }
        }
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}

$stdout = Join-Path $PSScriptRoot 'itheurasia-local.stdout.log'
$stderr = Join-Path $PSScriptRoot 'itheurasia-local.stderr.log'
$child = Start-Process -FilePath $node -ArgumentList 'server.js' -WorkingDirectory $standalone -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
Set-Content -LiteralPath (Join-Path $PSScriptRoot 'itheurasia-local.pid') -Value $child.Id
for ($attempt = 0; $attempt -lt 25; $attempt++) {
    try {
        $response = Invoke-WebRequest -Uri $url -TimeoutSec 2 -Headers @{ 'Accept-Language' = 'ru' }
        if ($response.StatusCode -eq 200 -and $response.Content -match '/itheurasia/projects/') {
            Write-Output "$url (PID $($child.Id))"
            return
        }
    } catch {
        if ($child.HasExited) { break }
    }
    Start-Sleep -Milliseconds 300
}
Get-Content -LiteralPath $stderr -Tail 30
throw 'The local server did not become ready'
