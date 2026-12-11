$ErrorActionPreference = 'Stop'
$directory = Join-Path $PSScriptRoot 'secrets'
New-Item -ItemType Directory -Force -Path $directory | Out-Null
$target = Join-Path $directory 'itheurasia-smtp.dpapi'
$settings = [Console]::In.ReadToEnd() | ConvertFrom-Json
if (!$settings.SMTP_PASS -or $settings.SMTP_PASS -match '[\r\n]') { throw 'Application password missing or invalid' }
$settings | ConvertTo-Json -Compress | ConvertTo-SecureString -AsPlainText -Force |
    ConvertFrom-SecureString | Set-Content -LiteralPath $target -Encoding ascii
Write-Output 'Local SMTP settings saved with Windows DPAPI'
