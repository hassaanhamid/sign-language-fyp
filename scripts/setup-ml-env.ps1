# One-time: creates .venv-ml with pinned numpy<2 + tensorflow (avoids Anaconda clashes).
# Activate before extract / export / eval Python scripts.
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
$Venv = Join-Path $Root ".venv-ml"
$Py = Join-Path $Venv "Scripts\python.exe"
$Req = Join-Path $PSScriptRoot "requirements-ml.txt"

if (-not (Test-Path $Py)) {
    Write-Host "Creating $Venv ..."
    python -m venv $Venv
}

Write-Host "Installing ML deps (numpy<2, tensorflow, opencv, ...)..."
& $Py -m pip install --upgrade pip
& $Py -m pip install -r $Req

Write-Host ""
Write-Host "OK. Use this venv for extract / export / eval:"
Write-Host "  .\.venv-ml\Scripts\activate"
Write-Host "  python scripts\extract_landmarks_tflite.py"
Write-Host "  python scripts\export_landmarks_tflite.py"
Write-Host "  python scripts\eval_offline.py"
