@echo off
rem Masaustune (varsa Baslat menusune de) "10 Parmak" kisayolu koyar.
rem Eski surumun kisayolu varsa bu klasordeki surume cevirir. Bir kez calistirmak yeter.
set "KLASOR=%~dp0"
powershell -NoProfile -Command "$k=$env:KLASOR.TrimEnd('\'); $w=New-Object -ComObject WScript.Shell; $a='10 Parmak.lnk'; $y=@(Join-Path ([Environment]::GetFolderPath('Desktop')) $a); $b=Join-Path ([Environment]::GetFolderPath('Programs')) $a; if(Test-Path -LiteralPath $b){$y+=$b}; foreach($l in $y){$s=$w.CreateShortcut($l); $s.TargetPath=Join-Path $k '10 Parmak.cmd'; $s.WorkingDirectory=$k; $s.WindowStyle=7; $s.IconLocation=(Join-Path $k 'web\img\10parmak_simge.ico')+',0'; $s.Save()}"
if errorlevel 1 (echo Kisayol olusturulamadi. & pause) else (ie4uinit.exe -show & echo Masaustune "10 Parmak" kisayolu kondu. & ping -n 4 127.0.0.1 >nul)
