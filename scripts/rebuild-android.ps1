# Clean rebuild after NDK or native config changes. Runs fix-android-windows first.
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

Write-Host "=== SignSpeak Android rebuild ===" -ForegroundColor Cyan

$fixScript = Join-Path $PSScriptRoot "fix-android-windows.ps1"
if (Test-Path $fixScript) {
    & $fixScript
}

Write-Host "Removing android/ ..."
Remove-Item -Recurse -Force android -ErrorAction SilentlyContinue

Write-Host "Removing node_modules/.cxx caches ..."
Get-ChildItem -Path node_modules -Recurse -Directory -Filter ".cxx" -ErrorAction SilentlyContinue |
    ForEach-Object { Remove-Item -Recurse -Force $_.FullName -ErrorAction SilentlyContinue }

Write-Host "Creating assets ..."
node scripts/create-assets.js

Write-Host "Prebuild (NDK 26 via plugins/with-ndk26.js) ..."
npx expo prebuild --platform android --clean

$settingsGradle = Join-Path $Root "android\settings.gradle"
if (Test-Path $settingsGradle) {
  $settings = Get-Content $settingsGradle -Raw
  if ($settings -notmatch 'version\("ndkVersion"') {
    Write-Host "Patching settings.gradle for NDK 26 ..." -ForegroundColor Yellow
    $settings = $settings -replace 'expoAutolinking\.useExpoVersionCatalog\(\)', @'
expoAutolinking.useExpoVersionCatalog {
  version("ndkVersion", "26.1.10909125")
}
'@
    Set-Content -Path $settingsGradle -Value $settings -NoNewline
  }
}

$projectGradle = Join-Path $Root "android\build.gradle"
if (Test-Path $projectGradle) {
  $gradle = Get-Content $projectGradle -Raw
  $fixed = $gradle -replace 'ndkVersion\s*=\s*"27\.1\.12297006"', 'ndkVersion = "26.1.10909125"'
  if ($gradle -notmatch 'ndkVersion = "26\.1\.10909125"') {
    $fixed = $gradle -replace 'ndkVersion\s*=\s*"[^"]+"', 'ndkVersion = "26.1.10909125"'
  }
  if ($gradle -ne $fixed) {
    Set-Content -Path $projectGradle -Value $fixed -NoNewline
    Write-Host "Patched android/build.gradle -> NDK 26" -ForegroundColor Yellow
  }
}

Write-Host ""
Write-Host "Done. Now run:  npx expo run:android" -ForegroundColor Green
Write-Host "Build log must show: ndk: 26.1.10909125" -ForegroundColor Yellow
