# SignSpeak — Offline accuracy improvement workflow

**Constraints:** React Native + Expo, fully offline, no server, no app restructure.  
**Goal:** Reliable recognition in real rooms (lighting, background, noise) before external evaluation.

---

## If phone accuracy is near-zero (remediation order)

Signing **after** ready countdown is correct. Near-zero live accuracy is usually
**domain shift + sparse stills + 80-way flat softmax**, not a broken hand parser.

| Priority | Fix | Why |
|----------|-----|-----|
| 1 | Rebuild APK (denser capture + lower gates + honest “best guess” UI) | More real frames; don’t hide predictions |
| 2 | **Re-export** after mirror fix (`x → −x`) | Train/app mirror math must match |
| 3 | Demo only **8–12 strong words** live | Softmax peaks higher |
| 4 | **Phone finetune** via `extract_phone_clips.py` | Highest ROI — WLASL ≠ your room |
| 5 | Optional: shrink `VOCAB_SIZE` to 15 for demos | Retrain for sharper peaks |

```powershell
.\.venv-ml\Scripts\activate
python scripts\export_landmarks_tflite.py
python scripts\eval_offline.py
npm run setup
npm run build:apk
```

Phone clips: `data/phone_finetune/<gloss>/*.mp4` then `python scripts\extract_phone_clips.py` and re-export.

On device:
- **Best guess: X (N%)** → model ran; if X often wrong → domain/timing
- **Only K hand frames** → capture/detection sparse
- Skeleton OK + wrong guess → classifier/domain, not hand TFLite

---

## Principle

Accuracy improves when **training looks like the phone**:

```
Same hand model (hand_landmark_lite.tflite)
+ same crop/resize (hand_preprocess.py = nativeHandLandmarks.ts)
+ similar motion length (enough real frames, not heavy padding)
+ data from YOUR phone and YOUR demo room
```

Do not change framework. Change **data**, **capture settings**, **training**, and **demo vocabulary**.

---

## Training robustness (lighting, background, noise) — YES, do this

**Inference on the phone stays unchanged** (no augment in `nativeHandLandmarks.ts`).  
**Training extraction** now adds a second pass per WLASL video with:

| Augmentation | Where | Simulates |
|--------------|--------|-----------|
| Brightness / contrast / saturation jitter | `hand_preprocess.py` | Room lighting, auto-exposure |
| Gaussian blur (35% of frames) | same | Soft focus, slight motion |
| RGB noise (40% of frames) | same | Sensor / compression noise |
| Crop ratio jitter ±4% | same | Hand not perfectly centered |
| Landmark Gaussian noise σ=0.025 | `export_landmarks_tflite.py` | Jitter from hand detector |
| Mirror + duplicate augmented windows | extract + export | Left/right, detection variance |

Controlled by `TRAINING_AUGMENT_PASS = True` in `extract_landmarks_tflite.py`.

**What this does NOT fix alone:** cluttered backgrounds, two-hand signs, or domain gap (WLASL vs your phone). Add **phone finetune clips** (Phase 2 below) for those.

**Audio noise:** irrelevant — app uses vision only.

---

## 50 one-handed words

The vocabulary is now **50 one-handed ASL signs** (`TARGET_CLASSES` in `wlasl_vocab.py`,
`SIGN_LABELS` in `constants/labels.ts` — same order). One-handed signs match the
single-hand tracking pipeline, so accuracy should hold up better than the old
mixed (one + two hand) 50-word set.

**Workflow (offline, same app structure):**

1. Vocabulary already set in `labels.ts` + `wlasl_vocab.py` (50 words, same order).
2. `python scripts/extract_wlasl_gifs.py` — regenerate `assets/signs/*.gif` + `signAssets.ts`.
3. `python scripts/extract_landmarks_tflite.py` — long run (~hours), with augment pass.
   - **Check per-class window counts.** Any class with ~0 windows = little WLASL data; swap it for another one-handed sign and update both files.
4. `python scripts/export_landmarks_tflite.py` → `eval_offline.py`.
5. `setup.ps1` + `npm run build:apk`.
6. **Live demo:** rehearse **8–12 strongest** words; show full 50 in the Vocabulary screen.

Verify which one-handed words actually exist in your WLASL copy:
`python -c "from wlasl_vocab import one_handed_in_wlasl_ranked as f; print(f())"`

---

## Phase 0 — Baseline (1 day)

### 0.1 Per-class offline score
```powershell
.\.venv-ml\Scripts\activate
python scripts\eval_offline.py
```
Note which glosses are **&lt;40%** — candidates to drop from live demo.

### 0.2 Phone baseline (manual log)
On the **same phone** used for external eval, in the **same room**:

| Word | 5 attempts | Correct |
|------|------------|---------|
| help | | |
| yes  | | |
| …    | | |

Use only words you will demo. This is your true metric — not WLASL offline %.

### 0.3 Pick demo set
For external eval, plan to demo **6–8 best words** live, not all 15. Keep 15 in app if needed; **script the demo** around strong classes.

**Strong one-hand candidates:** help, yes, no, drink, go, fine, candy, who  
**Risky two-hand / motion:** computer, book, chair, clothes, cousin, deaf, before

---

## Phase 1 — Match capture to training (small app tweak, big impact)

**Problem today:** App captures **8** landmark frames; model expects **30** → `resampleToLength()` invents 22 timesteps.

### 1.1 Increase motion samples (allowed — not a restructure)
In `components/SignCamera.tsx`, tune (rebuild APK after change):

| Constant | Now | Suggested |
|----------|-----|-----------|
| `MOTION_SAMPLES` | 8 | **16–20** |
| `SAMPLE_GAP_MS` | 120 | **100–150** |
| `quality` (takePictureAsync) | 0.35 | **0.5–0.6** if phone stays fast |

Target: **~2 s of real motion**, **12+ valid hand frames** before padding.

### 1.2 Align training windows
In `scripts/extract_landmarks_tflite.py`:

| Constant | Now | Suggested |
|----------|-----|-----------|
| `FRAME_STRIDE` | 2 | **1** (slower extract, denser motion) |
| `MAX_FRAMES_PER_VIDEO` | 90 | keep or **60** |

Re-extract WLASL so windows contain **real temporal density**, not sparse stride-2 only.

### 1.3 Keep Path A
Always extract with `assets/models/hand_landmark_lite.tflite` — never `extract_landmarks_npy.py` (MediaPipe mismatch).

---

## Phase 2 — Phone finetune data (highest ROI, offline)

WLASL ≠ your camera. Add **phone-recorded clips** into training.

### 2.1 Record finetune videos
- **Phone:** back camera, demo room lighting, plain background.
- **Per gloss:** 15–25 short clips (3–4 sec each), different arm positions.
- **One dominant hand** in frame (match current model).
- Save as: `data/phone_fineturn/<gloss>/<001>.mp4`

### 2.2 Extract with same pipeline
```powershell
python scripts\extract_phone_clips.py
```
Merges Path-A windows into existing `X_data.npy` / `y_data.npy`.

### 2.3 Mix ratio
Aim **~30–50% phone windows** in final training set for glosses you demo. WLASL alone for rare poses; phone for your room.

---

## Phase 3 — Retrain (offline, same architecture)

Stay **Conv1D → TFLite** (proven export on device). No LSTM/server for now.

```powershell
.\.venv-ml\Scripts\activate
python scripts\extract_landmarks_tflite.py   # after Phase 1.2 + phone data
python scripts\export_landmarks_tflite.py
python scripts\eval_offline.py
```

### 3.1 Training tweaks (in `export_landmarks_tflite.py`)
- **Epochs:** 60 → **80–100** if val accuracy still rising.
- **Augmentation:** increase landmark noise slightly (0.015 → **0.02–0.03**).
- **Split:** stratified by class; if possible, hold out **one signer** per class from WLASL (manual split — better honesty).

### 3.2 Success targets (realistic offline)
| Metric | Target before external |
|--------|-------------------------|
| Offline test (15 class) | **≥65%** |
| Per-class on demo words | **≥70%** on 6–8 chosen glosses |
| Live phone (demo room) | **≥60%** on scripted 5-word sequence |

### 3.3 Deploy model
```powershell
copy $env:USERPROFILE\landmarks.tflite assets\models\sign_model.tflite
# or
.\scripts\setup.ps1
npm run build:apk
```

---

## Phase 4 — Inference tuning (no UI restructure)

After new model, adjust in `constants/labels.ts` only if needed:

| Constant | Purpose |
|----------|---------|
| `CONFIDENCE_THRESHOLD` | Default **0.12** for 80-way; raise after phone finetune if false accepts rise |
| `MIN_CONFIDENCE_MARGIN` | Default **0.03**; raise if confused pairs persist |
| `MIN_MOTION_FRAMES` | Default **8** with dense capture |

Retest on phone after each change.

---

## Phase 5 — Real-world robustness (no new services)

### 5.1 Training-time augmentation (Python only)
In `hand_preprocess.py` / extract loop, randomly apply before hand model:
- Brightness ±15%
- Slight contrast jitter
- Rare horizontal flip (landmarks already mirror-augmented)

Simulates lighting without changing app.

### 5.2 Demo protocol (external eval)
Tell evaluators:
1. Back camera, arm’s length, one hand in guide box.
2. Plain wall behind hand if possible.
3. Sign **once smoothly** during the **Signing now…** window (after Get ready).
4. Use vocabulary list on screen.

Avoid: window backlight, two hands, repeating sign per frame number.

### 5.3 Optional: reduce vocabulary in model
If time is short: retrain on **10 one-hand glosses** only → smaller softmax, better accuracy. Update `labels.ts` + `wlasl_vocab.py` together.

---

## Phase 6 — Validation loop (repeat until external)

```
Record phone baseline
    → adjust capture constants (Phase 1)
    → add phone clips (Phase 2)
    → retrain (Phase 3)
    → copy model + build APK
    → phone test again
    → tune thresholds (Phase 4)
```

Stop when **demo script** (6–8 words × 5 tries) hits ≥60% correct.

---

## What NOT to do (given your constraints)

| Avoid | Why |
|-------|-----|
| FastAPI / WebSocket server | You must stay offline |
| Flutter rewrite | Not allowed |
| MediaPipe Python on phone | Breaks Path A alignment |
| LSTM before testing Conv1D + more data | Export risk; data fix comes first |
| Two-hand model without feature redesign | Needs 126-dim input + retrain — post–external eval |
| Demo all 15 words live | Weak classes drag perception |

---

## One-hand vs two-hand (honest scope)

Current model: **one hand, 63 dims**. For external eval:
- **Train and demo one-hand-dominant signs.**
- Mention in report: “Architecture supports extension to two-hand (126-dim); scoped to dominant hand for offline v1.”

---

## Checklist before external evaluation

- [ ] `eval_offline.py` ≥65% overall OR demo words ≥70% each  
- [ ] APK built after latest `sign_model.tflite` in `assets/models/`  
- [ ] Phone tested in **actual eval room**  
- [ ] Demo script: 6–8 words, rehearsed  
- [ ] How-to-use screen matches recording instructions  
- [ ] Team can explain Path A (train = infer hand pipeline)  

---

## Quick command summary

```powershell
# ML env
powershell -ExecutionPolicy Bypass -File .\scripts\setup-ml-env.ps1
.\.venv-ml\Scripts\activate

# Retrain pipeline
python scripts\extract_landmarks_tflite.py
python scripts\export_landmarks_tflite.py
python scripts\eval_offline.py

# App
.\scripts\setup.ps1
npm run build:apk
```

---

*Order of impact: **phone finetune data** &gt; **more real frames** &gt; **smaller demo vocab** &gt; **training augmentation** &gt; **threshold tuning**.*
