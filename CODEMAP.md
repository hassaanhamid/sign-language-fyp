# SignSpeak — code map (FYP)

Quick guide for the team. Each source file also has a short header comment.

## App flow

```
Sign → Text:  SignCamera → useNativeHandLandmarks → useSignRecognizer → label
Text → Sign:  index.tsx → parseSentence → SignAnimation (GIFs)
```

## Folders

| Folder | Purpose |
|--------|---------|
| `app/` | Screens (Expo Router): home translator, vocabulary, how-to-use |
| `components/` | UI: camera, GIF player, header, drawer, theme, error boundary |
| `hooks/` | TFLite hooks: hand landmarks + sign classifier |
| `lib/` | Image prep, landmark math, timeouts (must match Python scripts) |
| `constants/` | 15 gloss labels, GIF paths, hints |
| `assets/models/` | `hand_landmark_lite.tflite` + `sign_model.tflite` (from setup.ps1) |
| `scripts/` | Training pipeline, APK build, Android fixes |

## Retrain pipeline (Python)

1. `extract_landmarks_tflite.py` — WLASL videos → `X_data.npy`
2. `export_landmarks_tflite.py` — train Conv1D → `landmarks.tflite`
3. `eval_offline.py` — per-class accuracy check
4. `setup.ps1` — copy models into `assets/models/`
5. `npm run build:apk` — release APK

Use `.venv-ml` (see `setup-ml-env.ps1`) to avoid Anaconda NumPy issues.

## Key files to read first

- `app/index.tsx` — main UI
- `components/SignCamera.tsx` — recording + inference loop
- `hooks/useSignRecognizer.ts` — classifier thresholds
- `lib/keypoints.ts` + `scripts/landmark_utils.py` — must stay in sync
- `constants/labels.ts` + `scripts/wlasl_vocab.py` — same 15 words, same order
