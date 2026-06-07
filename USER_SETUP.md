# SignSpeak — what YOU need to do (≈15 minutes)

I built the app at:

`C:\Users\Hassaan Okarci\.cursor\projects\empty-window\signspeak-app`

The agent environment cannot run `npm` / `adb` on your PC, so **3 steps require you**. Everything else is already coded.

---

## What the app does

| Mode | How it works |
|------|----------------|
| **Sign → Text** | Camera → TensorFlow.js hand landmarks (63 numbers) → buffer 30 frames → your **TFLite** model → word |
| **Text → Sign** | Type a word from the 10-class vocabulary → animated sign card (add GIFs later under `assets/signs/`) |

**Offline after first launch:** Hand-detector weights download once (~few MB) on first open unless you bundle them later.

---

## Your 3 steps

### 1) Copy the correct model (one time)

Open **PowerShell**:

```powershell
cd "C:\Users\Hassaan Okarci\.cursor\projects\empty-window\signspeak-app"
.\scripts\setup.ps1
```

This copies `landmarks.tflite` **or** rebuilds it from `X_data.npy` **or** warns if you only have the wrong `final_model.tflite`.

**Do not rely on `final_model.tflite`** — that was a dummy (shape 30×126).

### 2) Install & build Android dev app

```powershell
npm install
npx expo run:android
```

Requirements:

- Android Studio + SDK
- Phone with USB debugging **or** emulator
- **Not Expo Go** — needs dev client (camera + TFLite native code)

First build can take **10–20 minutes**.

### 3) Optional — sign animations (text → sign)

Add loopable GIFs:

```
assets/signs/book.gif
assets/signs/drink.gif
… (one per word)
```

Then edit `constants/signAssets.ts` to `require()` each file.

Until then, text → sign shows a **pulsing card with the word name** (still demo-able for FYP).

---

## Vocabulary (must match training)

`book`, `drink`, `computer`, `before`, `chair`, `go`, `who`, `son`, `cool`, `finish`

---

## If sign → text is wrong or random

1. Confirm model shape: `python ..\signspeak\scripts\inspect_models.py`
   - Must show input shape `(1, 30, 63)`.
2. Re-run `.\scripts\setup.ps1` after exporting `landmarks.tflite`.
3. Use **good lighting**, one hand, hold sign ~1 second.

---

## What you do NOT need to do

- Write Kotlin / JSI / Flask server
- Merge GitHub branches manually (this app is self-contained)
- Retrain unless accuracy is poor (optional: rerun `wlasl to npy.ipynb`)

---

## Help me help you

If something fails, send:

1. Output of `.\scripts\setup.ps1`
2. Output of `npx expo run:android` (last 30 lines)
3. Screenshot of the app error

**Android build fails on Windows?** See **[BUILD_FIX.md](./BUILD_FIX.md)** — use `npm run move:short` then build from `C:\dev\signspeak-app`.

Switch Cursor to **Agent mode** in this project folder if you want me to fix build errors after you run step 2.
