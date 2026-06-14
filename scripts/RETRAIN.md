# Retrain sign model (Path A + C)

> Team note: Python scripts live in `scripts/`. App ML flow is  
> camera → `hand_landmark_lite.tflite` → 30×63 sequence → `sign_model.tflite` → label.

**Path A:** Extract landmarks with `hand_landmark_lite.tflite` — same as the phone app.  
**Path C:** Train on **15 glosses** (not 50) for better accuracy.

## Prerequisites

- WLASL videos at path in `scripts/wlasl_vocab.py`
- **Use the project ML venv** (avoids Anaconda NumPy 2 vs 1 clashes):

```powershell
cd D:\dev\signspeak-app
powershell -ExecutionPolicy Bypass -File .\scripts\setup-ml-env.ps1
.\.venv-ml\Scripts\activate
```

- Hand model in app: run `.\scripts\setup.ps1` once (downloads `hand_landmark_lite.tflite`)

## Steps (with `.venv-ml` activated)

```cmd
cd /d D:\dev\signspeak-app
.\.venv-ml\Scripts\activate

python scripts\extract_landmarks_tflite.py
python scripts\export_landmarks_tflite.py
python scripts\eval_offline.py
```

Then copy model into app (PowerShell):

```powershell
cd D:\dev\signspeak-app
.\scripts\setup.ps1
npm run build:apk
```

## What to expect

- `extract_landmarks_tflite.py` — slow (hours); prints sample count per class
- `export_landmarks_tflite.py` — prints **Test accuracy** (aim for >60% offline; >70% is good for 15 classes)
- `eval_offline.py` — sanity check on all saved windows

## Old script

`extract_landmarks_npy.py` used **MediaPipe** (wrong for current app). Do **not** use it for this pipeline.

## Vocabulary (15)

book, drink, computer, before, chair, go, clothes, who, candy, cousin, deaf, fine, help, no, yes
