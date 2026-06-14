# Android build fix (Windows)

Your error (`:expo-modules-core:buildCMakeDebug` / ninja stops at `ExpoViewEventEmitter.cpp.o`) on Windows is usually **not NDK 27 anymore** — it is:

1. **Path longer than 260 characters** (deep `node_modules` + `.cursor\projects\...`)
2. **Spaces in username** (`Hassaan Okarci`) breaking CMake/ninja
3. **Old Ninja 1.10** in Android SDK CMake (cannot handle long paths)

NDK **26.1.10909125** is already configured. CMake on your machine already points at NDK 26.

---

## Fix (do in this order)

### Step A — One-time Windows settings

**PowerShell as Administrator:**

```powershell
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force
```

Restart the PC.

### Step B — Move project to a short path (strongly recommended)

```powershell
cd "C:\Users\Hassaan Okarci\.cursor\projects\empty-window\signspeak-app"
npm run move:short
```

Then open **`C:\dev\signspeak-app`** in Cursor (not the old folder) and:

```powershell
cd C:\dev\signspeak-app
npm install
.\scripts\setup.ps1
npm run fix:android
npm run rebuild:android
npx expo run:android
```

### Step C — If you stay in the old folder

```powershell
cd "C:\Users\Hassaan Okarci\.cursor\projects\empty-window\signspeak-app"
npm run fix:android
npm run rebuild:android
npx expo run:android
```

`fix:android` upgrades SDK Ninja to 1.12.1, pins NDK 26 in `libs.versions.toml`, and wipes `.cxx` caches.

---

## Verify success

In the Gradle configure output you want:

```text
ndk: 26.1.10909125
```

Build should pass `:expo-modules-core:buildCMakeDebug[arm64-v8a]` (only **arm64** — faster, shorter paths).

---

## NDK 27 linker errors (older issue)

| Error | Meaning |
|-------|---------|
| `operator new/delete undefined` | NDK 27 — use NDK 26 (already in project) |
| `splashscreen_logo not found` | Run `node scripts/create-assets.js` |
| `Reanimated requires new architecture` | `newArchEnabled: true` in app.json |

Install NDK **26.1.10909125** in Android Studio → SDK Manager → SDK Tools → NDK (side by side).

---

## `2 errors generated` / `no member named 'format' in namespace 'std'`

Gradle extracts **new** `react-android` prefab caches during the build (debug vs release use different transform folders). The patch must run **right before each CMake compile**, not only once at the start.

```powershell
cd D:\dev\signspeak-app
$env:GRADLE_USER_HOME = "$env:USERPROFILE\.gradle"
node scripts/patch-rn-android.js
Remove-Item -Recurse -Force .\android\app\.cxx -ErrorAction SilentlyContinue
npm run android
```

Use **`npm run android`** (not bare `npx expo run:android`) — it patches first.

`android/build.gradle` now re-patches automatically before every `buildCMake` / `configureCMake` task.

---

## Still failing?

Send the **20 lines above** `BUILD FAILED` (look for `ninja: error:` or `Filename longer than 260`).
