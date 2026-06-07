# Copy project to C:\dev\signspeak-app (avoids spaces + 260-char CMake paths on Windows)
$ErrorActionPreference = "Stop"
$Src = Split-Path $PSScriptRoot -Parent
$Dest = "D:\dev\signspeak-app"

Write-Host "Copying project to $Dest ..." -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path "C:\dev" | Out-Null

& robocopy $Src $Dest /MIR /NFL /NDL /NJH /NJS /nc /ns /np /XD node_modules android .git .cxx | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed with exit $LASTEXITCODE" }

Write-Host ""
Write-Host "Done. Open the SHORT path in Cursor and build from there:" -ForegroundColor Green
Write-Host "  cd $Dest"
Write-Host "  npm install"
Write-Host "  .\scripts\setup.ps1"
Write-Host "  npm run fix:android"
Write-Host "  npm run rebuild:android"
Write-Host "  npx expo run:android"
