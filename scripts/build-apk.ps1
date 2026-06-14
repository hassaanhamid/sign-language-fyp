# Builds release APK to dist/SignSpeak-release.apk (does not install to phone).
# Requires setup.ps1 first. First build may take 15–30 min.
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

$env:GRADLE_USER_HOME = Join-Path $env:USERPROFILE ".gradle"
$env:NODE_ENV = "production"
$env:ORG_GRADLE_PARALLEL = "false"

Write-Host "=== SignSpeak release APK (file only, no install) ===" -ForegroundColor Cyan
Write-Host "GRADLE_USER_HOME = $env:GRADLE_USER_HOME" -ForegroundColor DarkGray

$signModel = Join-Path $Root "assets\models\sign_model.tflite"
$handModel = Join-Path $Root "assets\models\hand_landmark_lite.tflite"
if (-not (Test-Path $signModel)) { throw "Missing sign_model.tflite. Run: .\scripts\setup.ps1" }
if (-not (Test-Path $handModel)) { throw "Missing hand_landmark_lite.tflite. Run: .\scripts\setup.ps1" }

node scripts/create-assets.js
node scripts/patch-rn-android.js
if ($LASTEXITCODE -ne 0) { throw "patch-rn-android.js failed" }

if (-not (Test-Path "android\gradlew.bat")) {
    Write-Host "Running expo prebuild (first time)..." -ForegroundColor Cyan
    npx expo prebuild --platform android
    if ($LASTEXITCODE -ne 0) { throw "expo prebuild failed" }
}

node scripts/patch-main-activity.js
if ($LASTEXITCODE -ne 0) { throw "patch-main-activity.js failed" }

Remove-Item -Recurse -Force "android\app\.cxx" -ErrorAction SilentlyContinue
$bundleCache = "android\app\build\generated\res\createBundleReleaseJsAndAssets"
Remove-Item -Recurse -Force $bundleCache -ErrorAction SilentlyContinue

Set-Location android
Write-Host "Gradle assembleRelease (APK file only)..." -ForegroundColor Cyan
.\gradlew.bat :react-native-worklets:prefabReleasePackage assembleRelease --no-daemon --no-parallel --max-workers=1
$gradleExit = $LASTEXITCODE
Set-Location $Root

if ($gradleExit -ne 0) {
    throw "Gradle assembleRelease failed (exit $gradleExit). APK was NOT built."
}

$apk = Get-ChildItem "android\app\build\outputs\apk\release\*.apk" | Select-Object -First 1
if (-not $apk) { throw "APK not found after build." }

$outDir = Join-Path $Root "dist"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$dest = Join-Path $outDir "SignSpeak-release.apk"
Copy-Item -Force $apk.FullName $dest

$sizeMb = [math]::Round($apk.Length / 1048576, 1)

Write-Host ""
Write-Host "APK ready (not installed):" -ForegroundColor Green
Write-Host "  $dest"
Write-Host ('  ' + $sizeMb + ' MB')
