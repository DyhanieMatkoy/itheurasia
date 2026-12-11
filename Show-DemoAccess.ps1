$ErrorActionPreference = 'Stop'
$file = Join-Path $PSScriptRoot 'src/secrets/itheurasia-demo-access.dpapi'
$secure = (Get-Content -LiteralPath $file -Raw).Trim() | ConvertTo-SecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    Write-Output 'https://abitek.su:18443/itheurasia-demo/login'
    Write-Output 'Username: demo'
    Write-Output ('Password: ' + [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr))
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
