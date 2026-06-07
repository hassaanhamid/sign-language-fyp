# Clean Android rebuild after NDK / native config changes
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

Write-Host ""
Write-Host "Done. Now run:  npx expo run:android" -ForegroundColor Green
Write-Host "Build log must show: ndk: 26.1.10909125" -ForegroundColor Yellow
