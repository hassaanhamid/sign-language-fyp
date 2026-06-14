# SignSpeak — quick setup

Full instructions: **[README.md](./README.md)**

## Minimum steps after clone

```powershell
cd C:\dev\signspeak-app
npm install
.\scripts\setup.ps1
npm run android
```

Or release APK:

```powershell
npm run build:apk
# → dist\SignSpeak-release.apk
```

## Requirements

- Node.js 20+
- Android Studio + SDK 35 + NDK 26
- USB phone or emulator

## Models

Bundled in `assets/models/` on GitHub. Run `setup.ps1` only if files are missing.

## Retrain (optional)

See [scripts/RETRAIN.md](./scripts/RETRAIN.md)
