@echo off
rem SPDX-License-Identifier: GPL-3.0-only
echo Export any mappings you want to keep and remove the Firefox extension separately.
choice /M "Remove the qBit Explorer helper from this account"
if errorlevel 2 exit /b
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $dest=Join-Path $env:LOCALAPPDATA 'qBitExplorer'; [Microsoft.Win32.Registry]::CurrentUser.DeleteSubKey('Software\Mozilla\NativeMessagingHosts\local.qbit_explorer',$false); foreach($f in 'qBitExplorer.exe','local.qbit_explorer.json','firefox\manifest.json','firefox\menu.js','firefox\background.js','firefox\settings.js','firefox\settings.html','firefox\style.css','firefox\LICENSE','firefox\NOTICE.txt','firefox\icon.svg'){ $p=Join-Path $dest $f; if(Test-Path -LiteralPath $p){Remove-Item -LiteralPath $p -Force}}; foreach($p in (Join-Path $dest 'firefox'),$dest){if([IO.Directory]::Exists($p) -and [IO.Directory]::GetFileSystemEntries($p).Length -eq 0){[IO.Directory]::Delete($p)}}"
if errorlevel 1 echo Removal failed. Check the error above.
pause
