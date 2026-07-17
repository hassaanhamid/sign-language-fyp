# Retrain sign model (Path A + C)

> Team note: Python scripts live in `scripts/`. App ML flow is  
> camera → `hand_landmark_lite.tflite` → 30×63 sequence → `sign_model.tflite` → label.

**Path A:** Extract landmarks with `hand_landmark_lite.tflite` — same as the phone app.  
**Vocabulary:** **80 one-handed** signs — `VOCAB_SIZE = 80` in `wlasl_vocab.py`, ranked by WLASL video count.  
Run `python scripts\sync_labels_from_vocab.py` after any vocab change (updates `constants/labels.ts`).  
**Robustness:** Training applies lighting/blur/noise in `hand_preprocess.py` (not on phone).

> One-handed words are used because the app tracks a single hand. If a class shows
> ~0 windows after extraction (limited WLASL data), swap it for another one-handed
> sign. Check membership/data with:
> `python -c "from wlasl_vocab import one_handed_in_wlasl_ranked as f; print(f())"`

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

python scripts\sync_labels_from_vocab.py
python scripts\extract_wlasl_gifs.py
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

## Vocabulary (50, one-handed)

drink, eat, who, candy, cousin, deaf, fine, no, yes, hearing, man, woman, mother, father, boy, girl, aunt, uncle, black, white, red, blue, green, yellow, orange, hot, cool, like, cat, dog, bird, apple, water, milk, where, what, why, sorry, please, hungry, thirsty, kiss, summer, bored, understand, know, forget, think, dream, go

Text→Sign GIFs: run `npm run extract:gifs` to (re)generate `assets/signs/*.gif` + `constants/signAssets.ts` for these words.
