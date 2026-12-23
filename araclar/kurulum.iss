; 10 Parmak kurulum dosyasi (Inno Setup 6). Derleme: araclar\kurulum_olustur.ps1
; Kurulum yalnizca dosya kopyalar ve kisayol koyar: komut, PowerShell ya da program calistirmaz,
; yonetici izni istemez, internete baglanmaz.
#ifndef Surum
  #error Surum verilmedi: kurulum_olustur.ps1 ile derleyin
#endif
#define Ad "10 Parmak"
#define Depo "https://github.com/sabribeyaz-bot/10-parmak"

[Setup]
; AppId degismemeli: yeni surum eskisinin yerine bununla kurulur
AppId={{7E0B6C52-3B0D-4E55-9C2A-10A9B5D3F0A1}
AppName={#Ad}
AppVersion={#Surum}
AppVerName={#Ad} {#Surum}
AppPublisher=sabribeyaz-bot
AppPublisherURL={#Depo}
AppSupportURL={#Depo}
AppUpdatesURL={#Depo}/releases
VersionInfoVersion={#Surum}
VersionInfoProductName={#Ad}
VersionInfoDescription={#Ad} klavye çalışma programı kurulumu
; Onceki kurulumlarla ayni klasor. Kullanici kayitlari ayri yerdedir (10Parmak-Kayit), kurulum onlara dokunmaz.
DefaultDirName={localappdata}\10Parmak
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
MinVersion=10.0
SetupIconFile=..\web\img\10parmak.ico
UninstallDisplayIcon={app}\web\img\10parmak_simge.ico
UninstallDisplayName={#Ad}
WizardStyle=modern
; Virus tarayicisi icerigi kolayca acip gorebilsin diye en yaygin, sade sikistirma
Compression=zip
SolidCompression=no
OutputDir=..
OutputBaseFilename=10_Parmak_Kurulum_{#Surum}

[Languages]
Name: "tr"; MessagesFile: "compiler:Languages\Turkish.isl"

[Messages]
tr.FinishedLabel=[name] kuruldu. Masaüstündeki "10 Parmak" simgesine çift tıklayarak açabilirsiniz.

[Files]
Source: "..\10 Parmak.cmd"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\ag_yardimcisi.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\web\*"; DestDir: "{app}\web"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{userdesktop}\{#Ad}"; Filename: "{app}\10 Parmak.cmd"; WorkingDir: "{app}"; IconFilename: "{app}\web\img\10parmak_simge.ico"; Comment: "10 Parmak klavye çalışma programı"; Flags: runminimized
Name: "{userprograms}\{#Ad}"; Filename: "{app}\10 Parmak.cmd"; WorkingDir: "{app}"; IconFilename: "{app}\web\img\10parmak_simge.ico"; Comment: "10 Parmak klavye çalışma programı"; Flags: runminimized
