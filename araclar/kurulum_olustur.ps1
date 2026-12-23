# 10_Parmak_Kurulum_X.Y.exe dosyasini Inno Setup 6 ile uretir (https://jrsoftware.org/isdl.php).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

$iscc = @(
  "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
  "$env:ProgramFiles\Inno Setup 6\ISCC.exe",
  "$env:LocalAppData\Programs\Inno Setup 6\ISCC.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw 'Inno Setup 6 bulunamadi: https://jrsoftware.org/isdl.php' }

# Surum numarasi acilis ekranindan okunur; dosya adina ve kurulum penceresine yazilir
$html = [IO.File]::ReadAllText((Join-Path $root 'web\index.html'), [Text.Encoding]::UTF8)
if ($html -cnotmatch 'splash-ver">[^<]*?(\d+(\.\d+)+)<') { throw 'web\index.html icinde surum numarasi bulunamadi' }
$surum = $Matches[1]

& $iscc /Qp "/DSurum=$surum" (Join-Path $PSScriptRoot 'kurulum.iss')
if ($LASTEXITCODE -ne 0) { throw "Inno Setup basarisiz oldu ($LASTEXITCODE)" }
Get-Item (Join-Path $root "10_Parmak_Kurulum_$surum.exe") | Select-Object Name, Length, LastWriteTime
