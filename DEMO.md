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

## Vocabulary (10 words)

book, drink, computer, before, chair, go, who, son, cool, finish

## Adding more words (up to ~50)

1. Add label in `constants/labels.ts`
2. Retrain / export model with new class count
3. Run `extract_wlasl_gifs.py` (extend `VOCAB` list)
4. Rebuild app

## Troubleshooting

| Issue | Fix |
|-------|-----|
| White camera flash | Reload app (animateShutter off, 400ms capture) |
| No hand detection | Wi‑Fi once for TF.js download; reload |
| Random/wrong signs | Re-run `export_landmarks_tflite.py` + `setup.ps1` |
| GIF not animating | Uses `expo-image` — reload Metro with `-c` |
