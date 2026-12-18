$ErrorActionPreference = 'Stop'
$desktopDir = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktopDir 'HireKit.lnk'
$launchScript = Join-Path $PSScriptRoot 'launch-app.ps1'

$wsh = New-Object -ComObject WScript.Shell
$sc = $wsh.CreateShortcut($shortcutPath)
$sc.TargetPath = 'powershell.exe'
$sc.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$launchScript`""
$sc.WorkingDirectory = Split-Path -Parent $PSScriptRoot
$sc.Description = 'HireKit — 本地优先全流程招聘工作台'

$edgeExe = "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edgeExe)) { $edgeExe = "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" }
if (Test-Path $edgeExe) { $sc.IconLocation = "$edgeExe,0" }

$sc.Save()
Write-Output "桌面快捷方式已创建：$shortcutPath"
