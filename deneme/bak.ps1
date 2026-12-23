param([string]$os)
"PS $($PSVersionTable.PSVersion)"
$a = 'abcd1234efgh'; Start-Process powershell "-NoProfile -ExecutionPolicy Bypass -File ag_yardimcisi.ps1 -Port 23456 -Anahtar $a" -WindowStyle Hidden; Start-Sleep 4
function Iste($n, $b) { $b | Out-File "$env:TEMP\g.txt" -Encoding ascii -NoNewline; curl.exe -s -X POST --data-binary "@$env:TEMP\g.txt" "http://127.0.0.1:23456/$n`?k=$a" }
"bos: $(Iste 'oku' '')"
$p1 = 'A' * 12000
foreach ($t in 'B', 'C') { "yaz0: $(Iste 'yaz' "i=0`nn=2`nd=$p1") yaz1: $(Iste 'yaz' "i=1`nn=2`nd=$t")" }
$o = (Iste 'oku' '') -join "`n"; "oku uzunluk $($o.Length) son=$($o.Substring($o.Length - 1))"
Get-ChildItem "$env:LOCALAPPDATA\10Parmak-Kayit" | ForEach-Object { "$($_.Name) $($_.Length)" }
