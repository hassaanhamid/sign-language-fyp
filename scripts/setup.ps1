# One-time setup: copy TFLite model into the app
$ErrorActionPreference = "Stop"

$HomeDir = "C:\Users\Hassaan Okarci"
$AppRoot = Split-Path $PSScriptRoot -Parent
$Dest = Join-Path $AppRoot "assets\models\sign_model.tflite"

New-Item -ItemType Directory -Force -Path (Split-Path $Dest) | Out-Null

$Landmarks = Join-Path $HomeDir "landmarks.tflite"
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
    Write-Host "Installing Python deps if needed (numpy, tensorflow, scikit-learn)..."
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
    Write-Warning "Re-run wlasl to npy.ipynb for a real model if results are wrong."
    Copy-Model -Source $FinalDummy -Name "final_model.tflite (dummy)"
}
else {
    throw ("No model found in " + $HomeDir + ". Need landmarks.tflite or X_data.npy")
}

$size = (Get-Item $Dest).Length
if ($size -lt 50000) {
    Write-Host ""
    Write-Host "ERROR: sign_model.tflite is only $size bytes (dummy/invalid)." -ForegroundColor Red
    Write-Host "In Anaconda Prompt (base), run:" -ForegroundColor Yellow
    Write-Host "  cd /d D:\dev\signspeak-app"
    Write-Host "  python scripts\convert_keras_to_tflite.py"
    Write-Host "  powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1"
    exit 1
}

Write-Host ""
Write-Host "Setup done. Model size: $size bytes" -ForegroundColor Green
Write-Host "Next commands:"
Write-Host ('  cd "' + $AppRoot + '"')
Write-Host "  npm install"
Write-Host "  npx expo run:android"
