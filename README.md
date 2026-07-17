# SignSpeak

Offline American Sign Language (ASL) mobile app for **Final Year Project (FYP)**.

| Mode | What it does |
|------|----------------|
| **Sign → Text** | Camera records your sign → hand landmarks → TFLite classifier → word label |
| **Text → Sign** | Type a sentence → plays WLASL GIF animations for known words |

Everything runs **on the device**. There are **no API keys**, cloud calls, or backend server.

---

## Table of contents

1. [Requirements](#requirements)
2. [Get the code from GitHub](#1-get-the-code-from-github)
3. [Install Node.js and project dependencies](#2-install-nodejs-and-project-dependencies)
4. [Install Android Studio (for phone builds)](#3-install-android-studio-for-phone-builds)
5. [Verify models and assets](#4-verify-models-and-assets)
6. [Run on a phone or emulator](#5-run-on-a-phone-or-emulator)
7. [Build a release APK](#6-build-a-release-apk)
8. [Optional: retrain the model (Python)](#7-optional-retrain-the-model-python)
9. [Vocabulary](#vocabulary-15-words)
10. [Project structure](#project-structure)
11. [What is on GitHub vs installed locally](#what-is-on-github-vs-installed-locally)
12. [Troubleshooting](#troubleshooting)
13. [Further reading](#further-reading)

---

## Requirements

| Tool | Version / notes |
|------|-----------------|
| **Git** | To clone the repository |
| **Node.js** | **20 LTS** or newer ([nodejs.org](https://nodejs.org)) |
| **npm** | Comes with Node.js |
| **Android Studio** | For SDK, emulator, and native Android build ([developer.android.com/studio](https://developer.android.com/studio)) |
| **Physical Android phone** | Recommended (USB debugging) — or use an emulator |
| **Python 3.10–3.12** | Only if you **retrain** the model (optional) |
| **Windows** | Primary dev OS for this project; paths below use PowerShell |

**Not supported:** Expo Go alone — this app uses native TFLite and a **dev client** / release APK.

---

## 1. Get the code from GitHub

```powershell
# Pick a short path (helps Windows Android builds — see BUILD_FIX.md)
cd C:\
git clone https://github.com/YOUR_ORG/signspeak-app.git
cd signspeak-app
```

Replace the URL with your actual GitHub repository URL.

If your username or path has **spaces**, prefer cloning to `C:\dev\signspeak-app`:

```powershell
npm run move:short   # only if you cloned elsewhere and need to copy to C:\dev\signspeak-app
```

---

## 2. Install Node.js and project dependencies

1. Install **Node.js 20 LTS** from [https://nodejs.org](https://nodejs.org).
2. Open **PowerShell** in the project folder:

```powershell
cd C:\dev\signspeak-app   # or your clone path

node -v    # should show v20.x or v22.x
npm -v

npm install
```

`npm install` downloads all JavaScript libraries into `node_modules/` (this folder is **not** on GitHub — it is recreated by this command).

Post-install scripts patch React Native Android for NDK 26 automatically.

---

## 3. Install Android Studio (for phone builds)

1. Download and install [Android Studio](https://developer.android.com/studio).
2. Open **SDK Manager** and install:
   - **Android SDK Platform 35**
   - **Android SDK Build-Tools 35**
   - **NDK 26.1.10909125** (Side by side)
   - **CMake** (latest offered)
3. Set environment variables (Windows — **System** or **User**):

| Variable | Example value |
|----------|----------------|
| `ANDROID_HOME` | `C:\Users\YOUR_NAME\AppData\Local\Android\Sdk` |
| `JAVA_HOME` | `C:\Program Files\Android\Android Studio\jbr` |

Add to **Path**:

- `%ANDROID_HOME%\platform-tools` (for `adb`)
- `%ANDROID_HOME%\cmdline-tools\latest\bin` (optional)

4. Restart PowerShell after changing env vars.

**Optional — fix common Windows issues once:**

```powershell
npm run fix:android
```

---

## 4. Verify models and assets

The repo includes critical files under **`assets/`**:

```
assets/
  models/
    sign_model.tflite          ← 15-class sign classifier (30×63 input)
    hand_landmark_lite.tflite  ← hand joint detector (224×224 input)
  signs/
    *.gif                      ← Text→Sign animations (one per word)
  images/
    icon.png, splash, logo     ← App branding
```

Run setup to **verify** models (or download hand model if missing):

```powershell
.\scripts\setup.ps1
```

If both `.tflite` files are already in `assets/models/`, setup prints **OK** and exits.

If `hand_landmark_lite.tflite` is missing, setup downloads it from Google (needs internet once).

If `sign_model.tflite` is missing, setup looks in your user folder for `landmarks.tflite` or runs export from `X_data.npy`. You can set a custom folder:

```powershell
$env:SIGNSPEAK_HOME = "C:\path\to\your\exported\models"
.\scripts\setup.ps1
```

---

## 5. Run on a phone or emulator

### Phone (recommended)

1. Enable **Developer options** → **USB debugging** on the Android phone.
2. Connect USB; accept the debugging prompt.
3. Check connection:

```powershell
adb devices
```

4. Build and install the **development** app (first run **15–30 minutes**):

```powershell
$env:GRADLE_USER_HOME = "$env:USERPROFILE\.gradle"
npm run android
```

Or:

```powershell
npx expo run:android
```

5. After install, the app opens on the phone. Grant **camera** permission.

### Emulator

1. In Android Studio: **Device Manager** → create a device (Pixel, API 35).
2. Start the emulator.
3. Run `npm run android` as above.

---

## 6. Build a release APK

Produces a shareable APK (does **not** auto-install):

```powershell
cd C:\dev\signspeak-app
$env:GRADLE_USER_HOME = "$env:USERPROFILE\.gradle"
npm run build:apk
```

Output:

```
dist\SignSpeak-release.apk
```

Copy to the phone and install (allow “Install unknown apps” if sideloading).

---

## 7. Optional: retrain the model (Python)

Only needed if you want to change vocabulary or improve accuracy. Scripts live in **`scripts/`**.

### One-time Python environment

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup-ml-env.ps1
.\.venv-ml\Scripts\activate
```

### Dataset

Download **WLASL** separately. Edit paths in:

```
scripts/wlasl_vocab.py
```

Point `WLASL_ROOT` to your local WLASL folder (`WLASL_v0.3.json` + `videos/`).

### Pipeline

```cmd
python scripts\extract_landmarks_tflite.py   # hours — WLASL → X_data.npy
python scripts\export_landmarks_tflite.py    # train → landmarks.tflite
python scripts\eval_offline.py               # accuracy report
```

Then copy into the app:

```powershell
copy $env:USERPROFILE\landmarks.tflite assets\models\sign_model.tflite
# or
.\scripts\setup.ps1
npm run build:apk
```

Full details: **[scripts/RETRAIN.md](./scripts/RETRAIN.md)**

---

## Vocabulary (15 words)

The classifier only knows these glosses (order matters — index 0–14):

`book`, `drink`, `computer`, `before`, `chair`, `go`, `clothes`, `who`, `candy`, `cousin`, `deaf`, `fine`, `help`, `no`, `yes`

Defined in:

- `constants/labels.ts` (app)
- `scripts/wlasl_vocab.py` (training)

---

## Project structure

```
signspeak-app/
├── app/                 # Screens (Expo Router)
├── components/          # Camera, GIF player, UI
├── hooks/               # TFLite hand + sign hooks
├── lib/                 # Landmark math, image prep
├── constants/           # Labels, GIF map, hints
├── assets/              # Models, GIFs, icons  ← committed to Git
├── scripts/             # Python training + build scripts  ← committed to Git
├── plugins/             # Expo Android fixes (NDK, splash)
├── CODEMAP.md           # Short file-by-file guide for the team
├── BUILD_FIX.md         # Windows Android build fixes
└── package.json         # npm scripts and dependencies
```

See **[CODEMAP.md](./CODEMAP.md)** for what each file does.

---

## What is on GitHub vs installed locally

| On GitHub (committed) | Not on GitHub (reinstall locally) |
|----------------------|-----------------------------------|
| All source code (`app/`, `components/`, …) | `node_modules/` → `npm install` |
| `assets/` (models, GIFs, images) | `.expo/` build cache |
| `scripts/` (Python + PowerShell) | `android/` / `ios/` (generated on first build) |
| `plugins/`, config files | `.venv-ml/` → `setup-ml-env.ps1` |
| | `dist/` APK output → `npm run build:apk` |

No secrets or API keys are stored in the repository.

---

## Troubleshooting

| Problem | What to try |
|---------|-------------|
| Android build fails on Windows | Read **[BUILD_FIX.md](./BUILD_FIX.md)** — enable long paths, use `C:\dev\signspeak-app`, run `npm run fix:android` |
| `Missing sign_model.tflite` | Ensure `assets/models/sign_model.tflite` exists or run `.\scripts\setup.ps1` |
| Sign recognition random / wrong | Use back camera, one hand in box, good lighting; vocabulary must match training |
| Python NumPy / TensorFlow errors | Use `.venv-ml` — see `scripts/RETRAIN.md` |
| CMake / NDK errors | Install NDK **26.1.10909125** in SDK Manager; run `npm run rebuild:android` |

---

## Further reading

| Document | Purpose |
|----------|---------|
| [CODEMAP.md](./CODEMAP.md) | Team code tour |
| [docs/DEMO_QA.md](./docs/DEMO_QA.md) | General demo & viva Q&A |
| [docs/TECHNICAL_VIVA_QA.md](./docs/TECHNICAL_VIVA_QA.md) | Expert CS/ML viva (Conv1D, architecture, TFLite) |
| [docs/ACCURACY_WORKFLOW.md](./docs/ACCURACY_WORKFLOW.md) | Offline accuracy improvement before external eval |
| [scripts/RETRAIN.md](./scripts/RETRAIN.md) | Model training steps |
| [BUILD_FIX.md](./BUILD_FIX.md) | Windows native build fixes |
| [USER_SETUP.md](./USER_SETUP.md) | Short checklist (legacy) |

---

## npm scripts (quick reference)

| Command | Purpose |
|---------|---------|
| `npm install` | Install JS dependencies |
| `npm run setup` | Verify / copy TFLite models |
| `npm run android` | Build & install dev app on device |
| `npm run build:apk` | Release APK → `dist/` |
| `npm run fix:android` | Windows SDK / Ninja fixes |
| `npm run extract:landmarks` | Python: extract training data |
| `npm run export:model` | Python: train & export TFLite |
| `npm run eval:model` | Python: offline accuracy |

---

## Tech stack

- **Expo 54** + **React Native 0.81** (dev client, not Expo Go)
- **expo-camera** — live camera capture
- **react-native-fast-tflite** — on-device inference
- **hand_landmark_lite.tflite** — 21 hand joints (63 numbers per frame)
- **sign_model.tflite** — Conv1D classifier (30 frames × 63 features → 15 classes)
- **Python / TensorFlow** — offline training pipeline in `scripts/`

---

## License / academic use

FYP project — adjust license and GitHub URL before public release.
