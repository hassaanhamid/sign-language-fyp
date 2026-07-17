# SignSpeak — Demo & Viva Q&A (130 Questions)

Formal answers for FYP presentation, demo, and examiner questions.  
Keep answers short when speaking; expand only if asked.

---

## 1. Project overview

**Q1. What is SignSpeak?**  
An offline Android mobile app that translates between American Sign Language (ASL) glosses and text in two directions: Sign→Text (camera) and Text→Sign (GIF animations).

**Q2. What problem does it solve?**  
It reduces the communication gap between ASL users and non-signers by providing a portable, privacy-friendly tool that does not require internet or cloud services.

**Q3. Is this full ASL translation?**  
No. It recognizes a fixed set of 15 word-level glosses, not continuous sentences or grammar-level ASL.

**Q4. Who is the target user?**  
Students, educators, and anyone needing basic two-way sign–text communication for a limited vocabulary during learning or demonstration.

**Q5. Does the app work without internet?**  
Yes. After installation, inference runs entirely on the device. No API keys or backend server are used.

**Q6. What platforms are supported?**  
Android (primary). The stack is Expo/React Native, so iOS is possible but not the focus of this FYP build.

**Q7. What is the main deliverable?**  
A release APK (`SignSpeak-release.apk`), source code on GitHub, and an offline-trained TFLite model bundled in the app.

**Q8. What makes this an FYP-grade project?**  
It combines mobile development, on-device ML, dataset processing, model training, and end-to-end pipeline alignment—not just a UI wrapper around an API.

**Q9. What are the two modes of the app?**  
Sign→Text (camera recognition) and Text→Sign (typed words → sign GIF playback).

**Q10. Why offline-first?**  
Privacy (no video sent to cloud), reliability (no network dependency), and lower latency for real-time demo on ordinary phones.

---

## 2. Problem statement & motivation

**Q11. Why not use Google Translate or similar for sign language?**  
Commercial tools rarely offer robust ASL video recognition offline, and cloud video upload raises privacy and latency concerns unsuitable for our constraints.

**Q12. Why word-level glosses instead of full sentences?**  
Word-level classification is tractable on mobile hardware and matches WLASL’s structure; sentence-level ASL requires grammar, non-manual signals, and far more data.

**Q13. What is a gloss?**  
A written label for a sign (e.g. “book”, “help”)—not English word order, but a dictionary entry for one sign.

**Q14. Why focus on American Sign Language (ASL)?**  
WLASL, our dataset, is ASL-focused, and ASL is widely taught in academic and accessibility contexts.

**Q15. What gap existed in existing student projects?**  
Many prototypes use mismatched training vs inference pipelines or cloud APIs; we explicitly aligned both and shipped a real APK.

---

## 3. Technology stack — choices

**Q16. Why React Native?**  
Cross-platform UI with one codebase, strong ecosystem, and access to native modules (camera, TFLite) via Expo dev client.

**Q17. Why Expo?**  
Faster development, managed camera permissions, routing (Expo Router), and simplified native builds compared to bare React Native alone.

**Q18. Why not Flutter?**  
Team familiarity with JavaScript/TypeScript and Expo’s camera + asset tooling fit the project timeline; Flutter would be equally valid but a full rewrite.

**Q19. Why not native Android (Kotlin only)?**  
Kotlin-only would work for Android but exclude rapid UI iteration and shared logic; Expo gave faster FYP delivery with acceptable native performance.

**Q20. Why TensorFlow Lite?**  
Industry-standard format for on-device inference, small model size, and good Android support via `react-native-fast-tflite`.

**Q21. Why react-native-fast-tflite?**  
It runs `.tflite` models natively on the phone with low overhead—required for real-time hand + sign inference outside Expo Go.

**Q22. Why not TensorFlow.js for everything on the phone?**  
TF.js hand detection was tested but too slow on device (model download, CPU inference, stuck recording). Native TFLite is faster.

**Q23. Why expo-camera?**  
Stable camera API for still capture during recording, permission handling, and front/back switching.

**Q24. Why TypeScript?**  
Type safety across hooks, constants, and model shapes reduces runtime errors during FYP integration.

**Q25. Why Python for training?**  
Standard ML ecosystem (NumPy, OpenCV, TensorFlow) for WLASL video processing and model export—not feasible on the phone.

**Q26. Why Conv1D for the classifier?**  
Temporal sequences (30 frames × 63 features) suit 1D convolutions; they export cleanly to TFLite unlike LSTM in our earlier experiments.

**Q27. Why not LSTM?**  
An earlier holistic/LSTM model used 30×258 input and did not convert reliably to mobile TFLite; Conv1D on 30×63 landmarks is lighter and deployable.

**Q28. Why hand landmarks instead of raw video?**  
Landmarks compress motion into 63 numbers per frame—far smaller than pixels—so a phone can classify signs in milliseconds.

**Q29. Why MediaPipe hand_landmark_lite.tflite specifically?**  
Google’s lightweight hand model outputs 21 joints; we use the same TFLite file in training and on-device (Path A alignment).

**Q30. Why not use OpenCV on the phone for hands?**  
OpenCV does not provide trained hand joint detection out of the box; a dedicated hand model is required.

---

## 4. Technology stack — alternatives considered

**Q31. What was the alternative to Expo Go?**  
Expo dev client / release APK—required because Expo Go cannot load custom native TFLite modules.

**Q32. What was the alternative hand detector?**  
MediaPipe Hands via TensorFlow.js (`mediapipeHandDetector.ts`)—rejected for production due to speed.

**Q33. What was the old training extractor?**  
`extract_landmarks_npy.py` using MediaPipe on PC—deprecated because it did not match on-device `hand_landmark_lite.tflite`.

**Q34. What cloud options were avoided?**  
AWS Rekognition, Google Cloud Vision, Azure Video Indexer, and custom Flask servers—all rejected for offline/privacy goals.

**Q35. What was the alternative vocabulary size?**  
Originally ~50 WLASL classes; reduced to 15 (Path C) for more samples per class and better accuracy.

**Q36. What was the alternative model file?**  
`sign_language_model.tflite` (30×258) and dummy `final_model.tflite` (30×126)—wrong shapes for current app.

**Q37. Why not PyTorch Mobile?**  
Team pipeline was TensorFlow/Keras → TFLite; switching frameworks would delay delivery without clear benefit.

**Q38. Why not ONNX Runtime on mobile?**  
TFLite is better integrated with our export path and `react-native-fast-tflite`; ONNX was not needed.

**Q39. Alternative to GIF for Text→Sign?**  
Video clips, 3D avatars, or SVG animations—GIFs chosen for simplicity and offline bundling from WLASL.

**Q40. Alternative to WLASL?**  
MS-ASL, ASL Citizen, custom recordings—WLASL chosen for public availability and FYP reproducibility.

---

## 5. System architecture

**Q41. Describe the Sign→Text pipeline in one line.**  
Camera photo → hand landmark model → 63-dim vectors per frame → 30-frame sequence → sign classifier → label.

**Q42. Describe the Text→Sign pipeline.**  
User types text → words matched to vocabulary → GIF assets played in sequence.

**Q43. How many ML models run on the phone?**  
Two: `hand_landmark_lite.tflite` (detection) and `sign_model.tflite` (classification).

**Q44. Where is business logic vs ML logic?**  
UI in `app/` and `components/`; ML in `hooks/` and `lib/`; training in `scripts/`.

**Q45. What is Expo Router’s role?**  
File-based navigation: home (`index`), vocabulary, how-to-use, wrapped in a drawer layout.

**Q46. What does AppErrorBoundary do?**  
Catches React crashes and shows an error screen instead of a blank app during demo.

**Q47. Is there a backend server?**  
No. Zero server-side components.

**Q48. How do constants stay aligned with training?**  
`constants/labels.ts` and `scripts/wlasl_vocab.py` share the same 15 words in the same order (indices 0–14).

**Q49. What file orchestrates the camera recording loop?**  
`components/SignCamera.tsx`.

**Q50. What hook loads the sign classifier?**  
`hooks/useSignRecognizer.ts`.

---

## 6. Camera & “recording frames”

**Q51. What does “recording frames” mean in SignSpeak?**  
The app does not record video. It captures **8 still photos** in quick succession while the user performs the sign.

**Q52. Why still photos instead of video?**  
Simpler pipeline with `expo-camera`, easier per-frame hand inference, and timeouts on slow frames without decoding video.

**Q53. How many motion samples are captured?**  
`MOTION_SAMPLES = 8` frames per recognition attempt.

**Q54. What is the gap between samples?**  
`SAMPLE_GAP_MS = 120` milliseconds between captures (~1 second total recording window after countdown).

**Q55. What is the countdown for?**  
3-2-1 (`COUNTDOWN = 3`, 800 ms per step) so the user knows when to start and finish the sign.

**Q56. Should the user repeat the sign for each frame?**  
No. Perform the sign **once continuously** through countdown and recording—like one natural motion.

**Q57. What is `recordNonce`?**  
A counter bumped each time the user taps “Record Sign”; it triggers a new capture cycle in `SignCamera`.

**Q58. Why only ~8 frames when the model needs 30?**  
The classifier **interpolates/pads** raw frames to 30 steps via `buildSignSequence()` in `lib/keypoints.ts`.

**Q59. What is SEQUENCE_LENGTH?**  
30—the fixed number of time steps the sign model expects (30 × 63 input tensor).

**Q60. What if fewer than 4 hand frames are detected?**  
Recognition aborts with “no hand” / insufficient motion (`MIN_MOTION_FRAMES = 4`).

**Q61. Why timeouts on camera and hand detection?**  
`PHOTO_TIMEOUT_MS = 5000`, `HAND_TIMEOUT_MS = 4000`—prevents the UI freezing on slow devices; bad frames are skipped.

**Q62. Which camera is recommended?**  
Back camera by default—often better quality and less mirror confusion; front camera mirrors x-coordinates.

**Q63. What is MIN_HAND_SCORE?**  
0.3—minimum hand detection quality before a frame counts toward motion.

**Q64. What is the dashed box on camera UI?**  
A visual guide to keep one hand centered in frame for reliable landmarks.

**Q65. Does the app record audio?**  
No. Vision-only for sign recognition.

---

## 7. Hand landmarks & preprocessing

**Q66. How many hand joints are detected?**  
21 landmarks per hand (MediaPipe layout).

**Q67. Why 63 numbers per frame?**  
21 joints × 3 coordinates (x, y, z) = 63 features.

**Q68. What is wrist-relative normalization?**  
Subtract wrist position from all joints so the model is invariant to hand position in the image.

**Q69. What is palm scaling?**  
Divide by distance from wrist to middle-finger base (landmark 9) so hand size does not dominate features.

**Q70. What image size does the hand model expect?**  
224 × 224 RGB, normalized to [-1, 1].

**Q71. What is the center crop ratio?**  
85% (`CROP_RATIO = 0.85`) of the shorter image side—matches between app and `hand_preprocess.py`.

**Q72. Why downsample to max 256px before crop?**  
Faster JPEG decode and inference on phone without losing landmark quality.

**Q73. Where is image prep implemented in the app?**  
`lib/nativeHandLandmarks.ts` (must match `scripts/hand_preprocess.py`).

**Q74. What if no hand is in the frame?**  
Landmark energy check returns null; frame is skipped or recognition fails if too few valid frames.

**Q75. Does the app support two hands?**  
Hand model is configured for one hand; signing should use a single dominant hand in frame.

**Q76. What is mirror handling?**  
Classifier runs both normal and horizontally mirrored sequences and picks the higher-confidence result—helps left/right-handed users.

**Q77. Why mirror on front camera?**  
Front camera preview is mirrored; x-coordinates may be flipped for consistency with training.

---

## 8. Sign classifier & inference

**Q78. What is the sign model input shape?**  
(1, 30, 63)—batch, time steps, features.

**Q79. What is the output?**  
15 probabilities (softmax)—one per vocabulary gloss.

**Q80. How is the final label chosen?**  
Argmax of softmax, but only accepted if confidence ≥ 0.32 and margin over second class ≥ 0.04.

**Q81. What is CONFIDENCE_THRESHOLD?**  
0.32—minimum probability to accept a prediction (tuned for demo stability).

**Q82. What is MIN_CONFIDENCE_MARGIN?**  
0.04—top class must beat runner-up by this amount to avoid ambiguous guesses.

**Q83. What is “margin” in argmaxWithMargin?**  
Difference between highest and second-highest class probability—reduces confused outputs like “go” vs “before”.

**Q84. What network architecture is used?**  
Conv1D layers (64→128 filters), BatchNorm, MaxPooling, GlobalAveragePooling, Dense 128, Dropout 0.4, Dense 15 softmax.

**Q85. Why softmax?**  
Multi-class single-label classification—exactly one gloss per recording.

**Q86. What optimizer was used in training?**  
Adam, learning rate 1e-3, with EarlyStopping and ReduceLROnPlateau callbacks.

**Q87. Were class weights used?**  
Yes—balanced class weights to handle uneven WLASL sample counts per gloss.

**Q88. What augmentation was applied in training?**  
Random horizontal mirror per sequence and Gaussian noise (σ≈0.015).

**Q89. What was the train/test split?**  
80/20 stratified split per class (`stratified_split` in export script).

**Q90. What offline test accuracy was achieved?**  
Approximately **52.5%** on held-out windows for 15 classes—honest FYP baseline, room for improvement.

---

## 9. Dataset & training pipeline

**Q91. What dataset was used?**  
WLASL (Word-Level American Sign Language)—public research dataset of sign video clips.

**Q92. Where is WLASL configured?**  
`scripts/wlasl_vocab.py` — path to `WLASL_v0.3.json` and `videos/` folder.

**Q93. What is Path A?**  
Extract training landmarks with the **same** `hand_landmark_lite.tflite` and crop logic as the Android app.

**Q94. What is Path C?**  
Reduce vocabulary from ~50 to **15 glosses** for more training samples per class.

**Q95. What does extract_landmarks_tflite.py do?**  
Reads WLASL videos → hand model → normalized windows → saves `X_data.npy` and `y_data.npy`.

**Q96. What does export_landmarks_tflite.py do?**  
Trains Conv1D classifier → exports `landmarks.tflite` → copied to app as `sign_model.tflite`.

**Q97. What does eval_offline.py do?**  
Runs the exported model on all saved windows; reports overall and per-class accuracy.

**Q98. Why frame stride during extraction?**  
Every 2nd frame (`FRAME_STRIDE = 2`) speeds extraction; max 90 frames per video cap runtime.

**Q99. How long does extraction take?**  
Roughly 30–90 minutes for 15 classes on a typical PC—depends on disk and CPU.

**Q100. Why OpenCV in Python preprocessing?**  
Replaced slow pure-Python resize loops; matches app logic and speeds extraction dramatically.

**Q101. Why .venv-ml for Python?**  
Isolates NumPy&lt;2 and TensorFlow from Anaconda conflicts on Windows.

**Q102. Why was pipeline mismatch a problem?**  
Training with MediaPipe on full frames but inferring with TFLite on cropped phone photos caused wrong predictions (e.g. always “go”).

---

## 10. Text→Sign mode

**Q103. How does Text→Sign work?**  
User types text → `parseSentence()` splits words → known words map to GIFs in `constants/signAssets.ts` → `SignAnimation` plays them.

**Q104. What happens to unknown words?**  
They are listed as unknown; only vocabulary words get GIFs.

**Q105. Where do GIFs come from?**  
Extracted from WLASL videos via `scripts/extract_wlasl_gifs.py` into `assets/signs/`.

**Q106. How long is each GIF shown?**  
About 3.5 seconds per word (`WORD_MS = 3500` in SignAnimation).

**Q107. Can the user pause playback?**  
Yes—tap control in SignAnimation toggles play/pause for multi-word sentences.

**Q108. Is Text→Sign using ML?**  
No—it is dictionary lookup + animation, not sign generation from text.

---

## 11. Vocabulary & labels

**Q109. List the 15 supported glosses.**  
book, drink, computer, before, chair, go, clothes, who, candy, cousin, deaf, fine, help, no, yes.

**Q110. Why these 15 words?**  
Among WLASL classes with relatively high instance counts—more training data per gloss.

**Q111. Can the user add new words without retraining?**  
Text→Sign GIFs can be added manually, but Sign→Text requires retraining the classifier and updating `labels.ts`.

**Q112. Why must label order match between app and Python?**  
Classifier output index 3 must always mean the same word in training and inference.

**Q113. What is FEATURES_PER_FRAME?**  
63—documented constant in `labels.ts` for model contract clarity.

---

## 12. Build, deployment & repo

**Q114. How do you build the release APK?**  
`npm run build:apk` → outputs `dist/SignSpeak-release.apk`.

**Q115. What does setup.ps1 do?**  
Verifies or copies `sign_model.tflite` and `hand_landmark_lite.tflite` into `assets/models/`.

**Q116. Why is android/ not on GitHub?**  
Generated by Expo prebuild on first native build; recreated locally via `npm run android`.

**Q117. Why is node_modules not on GitHub?**  
Standard practice—restored with `npm install`.

**Q118. Are models committed to GitHub?**  
Yes—critical `.tflite` files in `assets/models/` are intended to be pushed for team reproducibility.

**Q119. Why NDK 26?**  
React Native 0.81 + Expo SDK 54 compatibility; NDK 27 caused build issues on Windows.

**Q120. What is BUILD_FIX.md for?**  
Windows long-path, Ninja, and CMake workarounds for Android native builds.

---

## 13. Privacy, security & ethics

**Q121. Is video uploaded anywhere?**  
No. Frames are processed locally and discarded after inference.

**Q122. Are API keys stored in the app?**  
No. The project uses no external APIs.

**Q123. Any GDPR concerns?**  
Minimal—no personal data collection; camera used only for on-device inference during user action.

**Q124. Bias concerns?**  
WLASL may not represent all signers equally; accuracy varies by skin tone, lighting, and signing style—acknowledged limitation.

**Q125. Could this replace a human interpreter?**  
No. It is an educational prototype, not certified accessibility equipment.

---

## 14. Limitations & honest weaknesses

**Q126. Why is 52.5% accuracy a limitation?**  
Below practical deployment threshold; live camera conditions differ from WLASL studio videos.

**Q127. Why does the app sometimes predict “go” or wrong words?**  
Confusion between similar motion patterns, domain shift (phone vs dataset), and limited frames per capture.

**Q128. Why not continuous recognition?**  
Each tap triggers one isolated recording—not streaming sign language interpretation.

**Q129. Lighting and background sensitivity?**  
Poor light or cluttered backgrounds degrade hand landmark quality.

**Q130. Why was video upload removed?**  
Too slow and inconsistent; camera-only path aligns with real-time demo goals.

---

## 15. Future work (if asked “what next?”)

**Q131. How to improve accuracy?**  
More aligned training data from phone captures, data augmentation, longer sequences, hyperparameter tuning, or fewer classes.

**Q132. Expand vocabulary?**  
Add glosses incrementally with balanced WLASL samples and retrain.

**Q133. iOS release?**  
Expo supports iOS; would need Apple dev account and TFLite testing on iPhone.

**Q134. Sentence-level ASL?**  
Would need sequence-to-sequence models, grammar, and non-manual markers—major research scope beyond this FYP.

**Q135. Use GPU / NNAPI on phone?**  
Possible TFLite delegate optimization for faster inference—not implemented in current build.

---

## Quick demo script (examiner watching)

1. Open app → grant camera.  
2. Sign→Text → tap Record → perform **help** once during countdown.  
3. Show predicted word + confidence.  
4. Switch Text→Sign → type `help fine yes` → show GIF sequence.  
5. Open Vocabulary → show 15 words.  
6. Mention: offline, two TFLite models, WLASL-trained, ~52.5% offline accuracy.

---

## One-line answers (rapid fire)

| Question | One line |
|----------|----------|
| Tech stack? | Expo 54, React Native, TypeScript, TFLite, Python/TensorFlow |
| Models on device? | hand_landmark_lite + sign_model (Conv1D) |
| Input to classifier? | 30 × 63 landmark sequence |
| Dataset? | WLASL, 15 glosses |
| Why not cloud? | Privacy, offline, no latency |
| Recording frames? | 8 photos, padded to 30 steps |
| Alternatives rejected? | TF.js hands, MediaPipe training mismatch, cloud APIs, LSTM mobile export |
| Main innovation? | Training pipeline matches on-device hand model (Path A) |
| Accuracy? | ~52.5% offline test (15-class) |
| Deliverable? | Android APK + GitHub source |

---

*Last updated for SignSpeak FYP evaluation. Adjust accuracy figure if you retrain.*
