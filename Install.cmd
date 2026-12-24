@echo off
rem SPDX-License-Identifier: GPL-3.0-only
setlocal
pushd "%~dp0" || exit /b 1
echo qBit Explorer 0.1.1 - Windows x64
echo Installs the Firefox helper for the current user only.
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $dest=Join-Path $env:LOCALAPPDATA 'qBitExplorer'; $addon=Join-Path $dest 'firefox'; New-Item -ItemType Directory -Force -Path $addon | Out-Null; Copy-Item -LiteralPath '.\qBitExplorer.exe' -Destination $dest -Force; foreach($file in 'manifest.json','settings.js','settings.html','style.css','LICENSE','NOTICE.txt','menu.js','background.js','icon.svg'){Copy-Item -LiteralPath (Join-Path '.\firefox' $file) -Destination $addon -Force}; $hostFile=Join-Path $dest 'local.qbit_explorer.json'; $registration=@{name='local.qbit_explorer';description='qBit Explorer';path=(Join-Path $dest 'qBitExplorer.exe');type='stdio';allowed_extensions=@('qbit-explorer-5f361732@extensions.example')}; [IO.File]::WriteAllText($hostFile,($registration | ConvertTo-Json),(New-Object System.Text.UTF8Encoding($false))); $key=[Microsoft.Win32.Registry]::CurrentUser.CreateSubKey('Software\Mozilla\NativeMessagingHosts\local.qbit_explorer'); try{$key.SetValue('',$hostFile)} finally{$key.Close()}; Write-Host 'Helper installed. Firefox manifest:' (Join-Path $addon 'manifest.json')"
if errorlevel 1 (
 echo Installation failed. Check the error above.
 popd
 pause
 exit /b 1
)
popd
echo In Firefox open about:debugging#/runtime/this-firefox
echo Choose Load Temporary Add-on and select the manifest shown above.
pause
