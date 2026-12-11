# Opens Kalidoface PSX in its own Chrome window for OBS Window Capture.
#
# Chrome stops drawing a window that another window covers (native window
# occlusion) and throttles pages it thinks nobody sees. With OBS capturing
# the window while you work in other programs, that is a frozen or black
# capture. A separate profile is what makes the flags below stick: flags only
# reach a fresh browser process, and a normal Chrome is usually already open.
#
#   tools\obs-chrome.cmd                       local copy, 720x720 window
#   tools\obs-chrome.cmd -Url https://...      the hosted copy instead
#   tools\obs-chrome.cmd -Width 540 -Height 540
#
# A smaller window is less for Chrome to composite and for OBS to capture;
# the canvas renders at a quarter resolution anyway, so scale it up in OBS
# with Scale Filtering set to Point and nothing is lost.
param(
  [string]$Url = 'http://127.0.0.1:5173/',
  [int]$Width = 720,
  [int]$Height = 720
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

function Test-Port([string]$hostName, [int]$port) {
  $c = New-Object System.Net.Sockets.TcpClient
  try {
    $r = $c.BeginConnect($hostName, $port, $null, $null)
    return $r.AsyncWaitHandle.WaitOne(300) -and $c.Connected
  } catch { return $false } finally { $c.Close() }
}

# the local copy needs the local server; start it minimised if it is not up
$u = [Uri]$Url
if (($u.Host -eq '127.0.0.1' -or $u.Host -eq 'localhost') -and -not (Test-Port $u.Host $u.Port)) {
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) { Write-Error 'Node.js is not installed, and the local server needs it.' }
  Start-Process -FilePath $node.Source -ArgumentList @((Join-Path $root 'tools\serve.mjs')) `
    -WorkingDirectory $root -WindowStyle Minimized
  for ($i = 0; $i -lt 30 -and -not (Test-Port $u.Host $u.Port); $i++) { Start-Sleep -Milliseconds 200 }
}

$candidates = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$browser = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $browser) { Write-Error 'Neither Chrome nor Edge was found.' }

$profileDir = Join-Path $env:LOCALAPPDATA 'KalidofacePSX\obs-profile'
$flags = @(
  "--user-data-dir=`"$profileDir`"",
  "--app=$Url",
  "--window-size=$Width,$Height",
  '--disable-features=CalculateNativeWinOcclusion',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
  '--disable-background-timer-throttling',
  '--no-first-run',
  '--no-default-browser-check'
)
Start-Process -FilePath $browser -ArgumentList $flags
