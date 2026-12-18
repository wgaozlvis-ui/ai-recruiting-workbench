$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$htmlPath = Join-Path $root 'docs\index.html'
if (-not (Test-Path $htmlPath)) {
    throw "未找到 docs\index.html，请先运行 npm run build"
}

$browserCandidates = @(
    "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles (x86)\Google\Chrome\Application\chrome.exe"
)
$exe = $browserCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $exe) {
    Start-Process $htmlPath
    exit 0
}

$profileDir = Join-Path $env:LOCALAPPDATA 'AIRecruitingWorkbench\Profile'
New-Item -ItemType Directory -Force -Path $profileDir | Out-Null
$uri = ([System.Uri]$htmlPath).AbsoluteUri

Start-Process -FilePath $exe -ArgumentList @(
    "--app=$uri",
    "--user-data-dir=$profileDir",
    "--window-size=1360,860",
    "--no-first-run"
)
