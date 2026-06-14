# Fixes common Windows Android build issues (long paths, Ninja, NDK). Run npm run fix:android
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

Write-Host "=== SignSpeak Windows Android fix ===" -ForegroundColor Cyan

# 1) Long paths (requires admin once; script only reports)
$lp = Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled -ErrorAction SilentlyContinue
if ($lp.LongPathsEnabled -eq 1) {
    Write-Host "[OK] Windows long paths enabled" -ForegroundColor Green
} else {
    Write-Host "[!] Long paths NOT enabled. Run PowerShell as Administrator:" -ForegroundColor Yellow
    Write-Host '    New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force'
    Write-Host "    Then restart PC." -ForegroundColor Yellow
}

# 2) Patch React Native std::format (NDK 26 has no std::format)
$patchScript = Join-Path $PSScriptRoot "patch-rn-android.js"
if (Test-Path $patchScript) {
    node $patchScript
}

# 3) Pin NDK 26 in React Native version catalog
$Toml = Join-Path $Root "node_modules\react-native\gradle\libs.versions.toml"
if (Test-Path $Toml) {
    $text = Get-Content $Toml -Raw
    $new = $text -replace 'ndkVersion = "27\.1\.12297006"', 'ndkVersion = "26.1.10909125"'
    if ($text -ne $new) {
        Set-Content -Path $Toml -Value $new -NoNewline
        Write-Host "[OK] Patched react-native libs.versions.toml -> NDK 26.1.10909125" -ForegroundColor Green
    } else {
        Write-Host "[OK] libs.versions.toml already uses NDK 26" -ForegroundColor Green
    }
} else {
    Write-Host "[!] Run npm install first (libs.versions.toml missing)" -ForegroundColor Yellow
}

# 3b) Pin NDK 26 in android/build.gradle (prebuild writes 27.x here)
$ProjectGradle = Join-Path $Root "android\build.gradle"
if (Test-Path $ProjectGradle) {
    $gradle = Get-Content $ProjectGradle -Raw
    $newGradle = $gradle -replace 'ndkVersion\s*=\s*"27\.1\.12297006"', 'ndkVersion = "26.1.10909125"'
    if ($gradle -notmatch 'ndkVersion = "26\.1\.10909125"') {
        $newGradle = $gradle -replace 'ndkVersion\s*=\s*"[^"]+"', 'ndkVersion = "26.1.10909125"'
    }
    if ($gradle -ne $newGradle) {
        Set-Content -Path $ProjectGradle -Value $newGradle -NoNewline
        Write-Host "[OK] Patched android/build.gradle -> NDK 26.1.10909125" -ForegroundColor Green
    } else {
        Write-Host "[OK] android/build.gradle already uses NDK 26" -ForegroundColor Green
    }
    $Props = Join-Path $Root "android\gradle.properties"
    if (Test-Path $Props) {
        $propsText = Get-Content $Props -Raw
        if ($propsText -notmatch 'android\.ndkVersion') {
            Add-Content -Path $Props -Value "android.ndkVersion=26.1.10909125"
            Write-Host "[OK] Added android.ndkVersion to gradle.properties" -ForegroundColor Green
        }
    }
}

# 4) Upgrade Ninja bundled with Android SDK CMake (v1.10 breaks on long paths)
$sdk = $env:ANDROID_HOME
if (-not $sdk) { $sdk = $env:ANDROID_SDK_ROOT }
if (-not $sdk) { $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk" }

$ninjaDir = Join-Path $sdk "cmake\3.22.1\bin"
$ninjaExe = Join-Path $ninjaDir "ninja.exe"
if (-not (Test-Path $ninjaExe)) {
    Write-Host "[!] ninja.exe not found at $ninjaExe - install CMake 3.22.1 in SDK Manager" -ForegroundColor Yellow
} else {
    $ver = & $ninjaExe --version 2>&1
    Write-Host "Ninja at SDK: $ver"
    $needsNinjaUpgrade = ($ver -match '^1\.10\.') -or ($ver -match '^1\.11\.')
    if ($needsNinjaUpgrade) {
        $zip = Join-Path $env:TEMP "ninja-win.zip"
        $url = "https://github.com/ninja-build/ninja/releases/download/v1.12.1/ninja-win.zip"
        Write-Host "Downloading Ninja 1.12.1 ..."
        Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
        Expand-Archive -Path $zip -DestinationPath $env:TEMP -Force
        Copy-Item -Force (Join-Path $env:TEMP "ninja.exe") $ninjaExe
        Remove-Item $zip -Force -ErrorAction SilentlyContinue
        Write-Host "[OK] Replaced SDK ninja.exe with 1.12.1" -ForegroundColor Green
    } else {
        Write-Host "[OK] Ninja version looks fine" -ForegroundColor Green
    }
}

# 5) Wipe native caches (stale .cxx after NDK / path changes)
Write-Host "Cleaning native caches ..."
Remove-Item -Recurse -Force (Join-Path $Root "android\app\.cxx") -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force (Join-Path $Root "android\.gradle") -ErrorAction SilentlyContinue
Get-ChildItem -Path (Join-Path $Root "node_modules") -Recurse -Directory -Filter ".cxx" -ErrorAction SilentlyContinue |
    ForEach-Object { Remove-Item -Recurse -Force $_.FullName -ErrorAction SilentlyContinue }

$pathLen = $Root.Length
Write-Host ""
Write-Host "Project path length: $pathLen chars -> $Root"
if ($pathLen -gt 60 -or $Root -match " ") {
    Write-Host ""
    Write-Host "RECOMMENDED: build from a short path WITHOUT SPACES:" -ForegroundColor Yellow
    Write-Host "  .\scripts\move-to-short-path.ps1"
    Write-Host "  cd D:\dev\signspeak-app"
    Write-Host "  npm install"
    Write-Host "  npm run rebuild:android"
    Write-Host "  npx expo run:android"
}

Write-Host ""
Write-Host "Next: npm run rebuild:android   then   npx expo run:android" -ForegroundColor Green
