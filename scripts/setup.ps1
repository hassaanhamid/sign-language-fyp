# Copies trained landmarks.tflite + hand model into assets/models/ for the app.
# Run once after clone if models are missing, or after retraining.
$ErrorActionPreference = "Stop"

$AppRoot = Split-Path $PSScriptRoot -Parent
$Dest = Join-Path $AppRoot "assets\models\sign_model.tflite"
$HandDest = Join-Path $AppRoot "assets\models\hand_landmark_lite.tflite"

# Optional override: set SIGNSPEAK_HOME to folder with landmarks.tflite / X_data.npy
$HomeDir = if ($env:SIGNSPEAK_HOME) { $env:SIGNSPEAK_HOME } else { $env:USERPROFILE }

New-Item -ItemType Directory -Force -Path (Split-Path $Dest) | Out-Null

$signOk = (Test-Path $Dest) -and ((Get-Item $Dest).Length -gt 20000)
$handOk = (Test-Path $HandDest) -and ((Get-Item $HandDest).Length -gt 100000)
$Landmarks = Join-Path $HomeDir "landmarks.tflite"
$homeLandmarksNewer = (Test-Path $Landmarks) -and (
    -not (Test-Path $Dest) -or ((Get-Item $Landmarks).LastWriteTime -gt (Get-Item $Dest).LastWriteTime)
)

# After retrain, always copy newer landmarks.tflite from home (do not skip with stale model).
if ($homeLandmarksNewer) {
    Write-Host "Found newer landmarks.tflite in $HomeDir - copying into app..." -ForegroundColor Cyan
    Copy-Item -Force $Landmarks $Dest
    $signOk = $true
}

if ($signOk -and $handOk) {
    Write-Host "Models OK in assets/models/." -ForegroundColor Green
    Write-Host ("  sign_model.tflite: " + (Get-Item $Dest).Length + " bytes")
    Write-Host ("  hand_landmark_lite.tflite: " + (Get-Item $HandDest).Length + " bytes")
    Write-Host "Next: npm run build:apk  (rebuild APK after any model change)"
    exit 0
}

$Holistic = Join-Path $HomeDir "sign_language_model.tflite"
$FinalDummy = Join-Path $HomeDir "final_model.tflite"
$XData = Join-Path $HomeDir "X_data.npy"

function Copy-Model {
    param(
        [string]$Source,
        [string]$Name
    )
    Copy-Item -Force $Source $Dest
    Write-Host ("Copied " + $Name)
    Write-Host ("  -> " + $Dest)
}

if (Test-Path $Landmarks) {
    Copy-Model -Source $Landmarks -Name "landmarks.tflite (best for this app)"
}
elseif (Test-Path $XData) {
    Write-Host "landmarks.tflite not found. Exporting from X_data.npy..."
    Write-Host "Installing Python deps if needed (numpy tensorflow scikit-learn)..."
    python -m pip install numpy tensorflow scikit-learn --quiet
    $exportScript = Join-Path $PSScriptRoot "export_landmarks_tflite.py"
    python $exportScript
    $exported = Join-Path $HomeDir "landmarks.tflite"
    if (Test-Path $exported) {
        Copy-Model -Source $exported -Name "newly exported landmarks.tflite"
    }
    elseif (Test-Path $Holistic) {
        Write-Warning "Export failed. Falling back to sign_language_model.tflite (30x258)."
        Copy-Model -Source $Holistic -Name "sign_language_model.tflite"
    }
    elseif (Test-Path $FinalDummy) {
        Write-Warning "Export failed. Falling back to final_model.tflite (dummy 30x126)."
        Copy-Model -Source $FinalDummy -Name "final_model.tflite (dummy)"
    }
    else {
        Write-Host ""
        Write-Host "Fix: run this, then run setup again:"
        Write-Host "  python -m pip install numpy tensorflow scikit-learn"
        throw "Export failed and no .tflite fallback found."
    }
}
elseif (Test-Path $Holistic) {
    Write-Warning "Only sign_language_model.tflite found (input 30x258)."
    Write-Warning "This app expects 30x63. Recognition may not work well."
    Copy-Model -Source $Holistic -Name "sign_language_model.tflite"
}
elseif (Test-Path $FinalDummy) {
    Write-Warning "Using final_model.tflite - this is a DUMMY file (30x126)."
    Copy-Model -Source $FinalDummy -Name "final_model.tflite (dummy)"
}
else {
    throw ("No sign model found. Place sign_model.tflite in assets/models/, or landmarks.tflite / X_data.npy in " + $HomeDir)
}

if (-not (Test-Path $HandDest) -or (Get-Item $HandDest).Length -lt 100000) {
    $HandUrls = @(
        "https://storage.googleapis.com/mediapipe-assets/hand_landmark_lite.tflite",
        "https://github.com/google/mediapipe/raw/master/mediapipe/modules/hand_landmark/hand_landmark_lite.tflite"
    )
    Write-Host "Downloading native hand landmark model (MediaPipe TFLite)..."
    $ok = $false
    foreach ($url in $HandUrls) {
        try {
            Invoke-WebRequest -Uri $url -OutFile $HandDest -UseBasicParsing
            if ((Get-Item $HandDest).Length -gt 100000) {
                $ok = $true
                break
            }
        }
        catch {
            Write-Warning ("Download failed: " + $url)
        }
    }
    if (-not $ok) {
        throw "Could not download hand_landmark_lite.tflite - check internet and re-run setup.ps1"
    }
}
Write-Host ("Hand model OK: " + (Get-Item $HandDest).Length + " bytes")

$size = (Get-Item $Dest).Length
if ($size -lt 20000) {
    Write-Host ""
    Write-Host "ERROR: sign_model.tflite is only $size bytes (too small / corrupt)." -ForegroundColor Red
    Write-Host "In Anaconda Prompt (base), run:" -ForegroundColor Yellow
    Write-Host "  cd /d D:\dev\signspeak-app"
    Write-Host "  python scripts\export_landmarks_tflite.py"
    Write-Host "  powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1"
    exit 1
}

Write-Host ""
Write-Host "Setup done." -ForegroundColor Green
Write-Host ("  sign_model.tflite: " + $size + " bytes")
Write-Host ("  hand_landmark_lite.tflite: " + (Get-Item $HandDest).Length + " bytes")
Write-Host "Next commands:"
Write-Host ('  cd "' + $AppRoot + '"')
Write-Host "  npm install"
Write-Host "  npm run build:apk"
