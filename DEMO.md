# SignSpeak — demo checklist (FYP)

## Before evaluation (15 min)

```powershell
cd D:\dev\signspeak-app

# 1) Real sign→text model (if sign_model.tflite is only ~26 KB)
python scripts\export_landmarks_tflite.py
.\scripts\setup.ps1

# 2) WLASL GIFs (already done if assets/signs/*.gif exist)
python scripts\extract_wlasl_gifs.py

# 3) Run on phone
npx expo start --dev-client -c
```

## Demo script

1. **Text → Sign:** type `book drink go` → Translate → ASL GIFs play in sequence.
2. **Sign → Text:** good lighting, one hand in box, hold sign ~8–12 s until % reaches 100%.
3. Mention: *"Generative signing from text is planned; current reverse path uses WLASL reference clips."*

## Vocabulary (50 words)

Top 50 WLASL glosses by training-data count: book, drink, computer, before, chair, go, clothes, who, candy, cousin, deaf, fine, help, no, thin, walk, year, yes, all, black, cool, finish, hot, like, many, mother, now, orange, table, thanksgiving, what, woman, bed, blue, bowling, can, dog, family, fish, graduate, hat, hearing, kiss, language, later, man, shirt, study, tall, white

## Adding / refreshing words

1. Edit `scripts/wlasl_vocab.py` (`TARGET_CLASSES` order = model indices)
2. Mirror the same list in `constants/labels.ts`
3. Re-extract landmarks: `E:\Anaconda3\python.exe scripts\extract_landmarks_npy.py`
4. Retrain: `E:\Anaconda3\python.exe scripts\export_landmarks_tflite.py` then `.\scripts\setup.ps1`
5. Extract GIFs: `python scripts\extract_wlasl_gifs.py`
6. Reload app: `npx expo start --dev-client -c`

## Troubleshooting

| Issue | Fix |
|-------|-----|
| White camera flash | Reload app (animateShutter off, 400ms capture) |
| No hand detection | Wi‑Fi once for TF.js download; reload |
| Random/wrong signs | Re-run `export_landmarks_tflite.py` + `setup.ps1` |
| GIF not animating | Uses `expo-image` — reload Metro with `-c` |
