# SignSpeak — Technical Viva Q&A (CS / ML Experts)

Dense answers for evaluators with systems, ML, and mobile background.  
Assumes familiarity with CNNs, mobile deployment, and React Native.

---

## A. Application architecture — React Native vs Kotlin/Java

**Q1. Is the frontend purely React Native, purely Kotlin, or a mix?**  
**Mix.** Application logic and UI are **TypeScript/React Native** (Expo 54, RN 0.81, New Architecture enabled). The shipped Android binary also contains **Kotlin/Java** from Expo prebuild (`MainActivity.kt`, Gradle modules) and **native C++** inside TensorFlow Lite and React Native’s JNI layer. You do not maintain a separate Kotlin UI codebase; Kotlin is generated/wired by Expo and native modules.

**Q2. What runs in the JavaScript thread vs native thread?**  
UI rendering (React), navigation, camera orchestration, JPEG decode (`jpeg-js`), landmark normalization (`lib/keypoints.ts`), and sequence padding run on **JS**. TFLite `Interpreter::Invoke()` for hand and sign models runs in **native code** via `react-native-fast-tflite` (JNI → TFLite runtime, typically on CPU with XNNPACK).

**Q3. What is the role of `MainActivity.kt`?**  
Expo’s Android entry activity subclasses `ReactActivity`; it loads the React bundle and hosts the RN root view. We patch it (`plugins/with-main-activity-splash-fix.js`) to remove a broken `SplashScreenManager` hook and set `AppTheme` before React mounts—release APK stability fix, not business logic.

**Q4. Why not write the whole app in Kotlin with TFLite Java API?**  
Feasible, but FYP scope favored **one TS codebase** for UI + rapid iteration. Inference still hits native TFLite; the cost is a JS↔native bridge per `model.run()`, acceptable for ~8 inferences per user action.

**Q5. Is this Expo Go?**  
No. **Custom dev client / release APK.** Expo Go cannot load `react-native-fast-tflite` or bundled `.tflite` assets the way this project requires.

**Q6. What native modules are on the critical path?**  
`expo-camera` (CameraX pipeline on Android), `react-native-fast-tflite`, `expo-file-system` (image URI read), `react-native-reanimated` / `gesture-handler` (drawer). No custom JNI module authored by us.

**Q7. How are models loaded?**  
Bundled under `assets/models/`; Metro treats `.tflite` as an asset. `useTensorflowModel()` memory-maps the file and constructs a native `Interpreter` at runtime.

**Q8. New Architecture (`newArchEnabled: true`) — impact?**  
Uses RN’s newer native binding layer (Fabric/TurboModules path in SDK 54). Relevant for compatibility with current native deps; we did not author TurboModules ourselves.

**Q9. Where is “the frontend” in repo terms?**  
`app/`, `components/`, `hooks/`, `lib/`, `constants/` — all TypeScript. No `android/app/src/main/java/.../ui/` screens written by hand.

**Q10. Build artifact chain?**  
`npm run build:apk` → `expo prebuild` (generates `android/`) → Gradle `assembleRelease` → `dist/SignSpeak-release.apk`. `android/` is build output, not source of truth for app logic.

---

## B. CNN, Conv1D, Conv2D — what we use and why

**Q11. Does SignSpeak use a CNN?**  
**Two-stage:** (1) **Hand model** — `hand_landmark_lite.tflite` is a **Conv2D-style vision network** (MediaPipe) mapping 224×224 RGB → 21×(x,y,z). (2) **Sign model** — our trained **`sign_model.tflite` uses Conv1D only** on sequences (30×63), no Conv2D.

**Q12. Why Conv1D for the sign classifier, not Conv2D?**  
Input is **(T=30, F=63)** — time × engineered features, **not** a spatial image (H×W×C). Conv1D kernels slide along the **time axis** and learn temporal motifs (approach, hold, retract). Conv2D expects local 2D spatial structure (pixels); applying Conv2D on a (30×63) “image” would mix time and feature dimensions arbitrarily unless you redesign the tensor layout.

**Q13. Could we reshape (30,63) and run Conv2D?**  
You could treat it as a 1×30×63 or 30×63×1 pseudo-image, but that’s **not** standard spatiotemporal video CNN design (which would be Conv3D or CNN+LSTM on frame stacks). Conv1D is the direct, parameter-efficient operator for fixed-length 1D sequences.

**Q14. Why not an end-to-end 2D CNN on video frames?**  
- **Compute:** 8+ frames × 224×224×3 convolutions per recognition on a phone battery.  
- **Data:** WLASL diversity + small vocab still needs large params for pixel-level invariance.  
- **Deploy:** Bigger model, slower capture pipeline; harder to hit interactive latency.  
- **Design choice:** Factor into **frozen hand CNN** (general) + **small temporal head** (sign-specific) — classic **perception → compact representation → classifier**.

**Q15. Why not Conv3D (spatiotemporal CNN)?**  
Conv3D shines on raw video tubes (T×H×W). We already collapsed each frame to 63 dims; temporal modeling on that manifold is **1D sequence learning**, not 3D voxel learning. Conv3D would be redundant after landmark extraction.

**Q16. Why not a 2D CNN on a single “landmark image” (e.g. 21×3 heatmap)?**  
Possible for **single-frame** pose classification; many signs are **defined by motion** (path, speed). Single-frame 2D CNN discards temporal order unless you stack frames as channels (then you’re approximating Conv1D/Conv2D hybrid with awkward layout).

**Q17. Exact sign-model architecture?**  
```
Input (30, 63)
→ Conv1D(64, k=3, same) → BN → ReLU
→ Conv1D(64, k=3, same) → ReLU
→ MaxPool1D(2)
→ Conv1D(128, k=3, same) → BN → ReLU
→ Conv1D(128, k=3, same) → ReLU
→ GlobalAveragePooling1D
→ Dense(128, ReLU) → Dropout(0.4)
→ Dense(15, softmax)
```
~lightweight temporal CNN; exported with `TFLITE_BUILTINS` + `Optimize.DEFAULT`.

**Q18. Why GlobalAveragePooling1D instead of Flatten?**  
Reduces parameter count vs large Flatten after conv layers; adds mild translation invariance along temporal axis; smaller TFLite file.

**Q19. Why kernel size 3 on Conv1D?**  
Captures local temporal triplets (≈3 timesteps of motion context). k=1 = per-frame independent; k=30 = full sequence in one layer—k=3 is a standard compromise for short sequences.

**Q20. Why not LSTM/GRU/Transformer?**  
- **LSTM:** We had holistic/LSTM models at 30×258; **TFLite conversion** and op support were painful; latency and size higher.  
- **Transformer:** Overkill for 15-class, ~30-step sequences; attention blocks heavier on mobile CPU.  
- **Conv1D:** Fully supported in TFLite, parallelizable on CPU, trained and exported reliably.

**Q21. Is this “CNN-based” in the FYP sense?**  
Yes — **hierarchical convolutional networks** at both stages: spatial CNN (hand) + temporal CNN (sign). Not a single monolithic video CNN.

**Q22. What loss and output activation?**  
`sparse_categorical_crossentropy` with **softmax** — mutually exclusive gloss classes per window.

**Q23. Why softmax and not sigmoid multi-label?**  
One gloss per recording window; not multi-sign detection in one clip.

---

## C. Recording pipeline — technical detail

**Q24. Images or video codec?**  
**Discrete JPEG stills** via `CameraView.takePictureAsync()` — not `recordAsync()` / H.264. No video container, no frame decoder on device.

**Q25. Why 8 samples → 30 steps?**  
Capture budget (~1 s after countdown) limits usable frames on mid phones. Classifier was **trained on 30-step windows** from WLASL (sliding windows over denser frame streams). `buildSignSequence()` **resamples/pads** 8 vectors to T=30 so inference tensor shape matches training `(1,30,63)`.

**Q26. Is temporal resampling learned?**  
No — deterministic preprocessing (interpolation/padding in `lib/keypoints.ts`). The Conv1D layers learn from whatever aligned sequence is produced.

**Q27. Why `quality: 0.35` on JPEG?**  
Trade-off: smaller buffers, faster IO and decode, lower memory churn on JS heap during burst capture. Landmarks are robust to moderate compression on 224×224 input.

**Q28. Why downsample to max side 256 before 224 crop?**  
Matches training (`hand_preprocess.py`, `DECODE_MAX_SIDE=256`). Reduces JS decode work (smaller RGBA buffer) before center crop 85% → 224×224.

**Q29. What is the effective spatial resolution entering the hand CNN?**  
Always **224×224×3** float32 in [-1,1], regardless of camera megapixels.

**Q30. Timeout semantics?**  
`withTimeout` on photo (5s) and hand inference (4s) — fail-fast per frame so one slow frame doesn’t block the burst; dropped frames reduce `validCount`.

---

## D. Feature engineering & alignment

**Q31. Why wrist-relative normalization?**  
Translation invariance in normalized image coordinates: model sees hand **shape and motion**, not absolute screen position.

**Q32. Why scale by wrist–middle-MCP distance?**  
Approximate scale invariance (distance to camera / hand size). Fallback to index MCP if middle MCP degenerate.

**Q33. What is Path A?**  
**Training–inference parity:** WLASL frames processed with **same** `hand_landmark_lite.tflite` + same crop/downsample as phone. Earlier MediaPipe Python extraction caused **distribution shift** → collapsed accuracy.

**Q34. Dimensionality 63 vs old 258?**  
258 likely included pose/face/hands holistic features; we use **single-hand 21×3** only — smaller, faster, aligned with hand-only signing in demo.

**Q35. Mirror augmentation / dual inference?**  
Training: random horizontal flip on landmark sequences. Inference: run classifier on original + mirrored sequence, pick higher confidence+margin score — handles left/right hand and front-camera mirroring without doubling model size.

**Q36. Confidence 0.32 and margin 0.04 — calibrated?**  
Heuristic thresholds on validation behavior, not Platt scaling. Reject ambiguous softmax peaks (common confusion: `go`, `before`, etc.).

---

## E. TFLite, deployment & systems

**Q37. Why TFLite vs ONNX Runtime Mobile?**  
Keras → `TFLiteConverter` is one-step; `react-native-fast-tflite` expects `.tflite`; NNAPI/GPU delegates optional later.

**Q38. Which TFLite ops?**  
`target_spec.supported_ops = [TFLITE_BUILTINS]` — no custom ops; ensures mobile interpreter compatibility.

**Q39. Quantization?**  
`Optimize.DEFAULT` — weights may be quantized in conversion; activations float. Full INT8 would need representative dataset calibration (not done).

**Q40. Why arm64-v8a only?**  
`app.json` `buildArchs: ["arm64-v8a"]` — smaller APK; drops 32-bit devices (acceptable for 2025 demo phones).

**Q41. NDK 26 pin?**  
RN 0.81 + Expo SDK 54: NDK 27 `std::format` breakage in prefab headers on Windows; pinned via `plugins/with-ndk26.js`.

**Q42. Where does XNNPACK appear?**  
TFLite CPU delegate logs `Created TensorFlow Lite XNNPACK delegate` during Python extract — same family of optimized kernels on device.

**Q43. Model size constraints?**  
`sign_model.tflite` must be >20KB (`MIN_MODEL_BYTES`) — guards against copying dummy/empty file.

**Q44. Cold start path?**  
Load hand TFLite + sign TFLite on hook mount; first `Record Sign` may still pay camera warm-up cost.

---

## F. Dataset, training protocol

**Q45. WLASL leakage concern?**  
Train/test split 80/20 **stratified by class** on window samples, not strictly by signer ID — potential **signer leakage** if same performer appears in both splits; honest limitation for rigorous eval.

**Q46. Windowing during extract?**  
`sequence_windows()` slides over landmark frames from each video — multiple overlapping (30,63) samples per clip → more training data, correlated windows.

**Q47. Class weights formula?**  
`w_c = N / (C * n_c)` — inverse frequency balancing across 15 classes.

**Q48. Augmentation σ=0.015 on landmarks?**  
Small Gaussian noise on normalized coords — simulates landmark jitter from detection noise.

**Q49. Reported accuracy ~52.5% — which metric?**  
Held-out **window-level** top-1 accuracy after training in `export_landmarks_tflite.py` (`model.evaluate` on stratified test split). Not signer-disjoint, not live-camera eval.

**Q50. Why 15 classes?**  
Bias–variance trade-off: more instances per gloss, smaller softmax, better mobile demo stability than 50-way classifier with sparse data.

---

## G. Comparative / examiner trap questions

**Q51. “Why not MediaPipe Gesture Recognizer end-to-end?”**  
Custom vocabulary (WLASL glosses) requires **custom classifier**; MediaPipe offers generic canned gestures, not our 15 WLASL labels.

**Q52. “Why not pose estimation (BlazePose) + hands?”**  
Extra compute and features; signs here are hand-dominant; holistic 258-dim model failed mobile export alignment.

**Q53. “Is this real-time?”**  
**Interactive batch:** ~8 inferences over ~1 s, then one classification — not streaming 30 FPS continuous decoding.

**Q54. “Complexity of one recognition?”**  
O(8 × (JPEG decode + hand TFLite + 2 × sign TFLite)) — dominated by hand CNN per frame on CPU.

**Q55. “Why JavaScript for JPEG decode?”**  
`jpeg-js` pure JS — portable, no extra native dep; bottleneck accepted given 224×224 target; alternative would be native bitmap decode via expo-image-manipulator.

**Q56. “Could NNAPI speed this up?”**  
Possible delegate for hand/sign interpreters; not explicitly enabled in current RN TFLite wrapper config.

**Q57. “Difference vs cloud ASR pipeline?”**  
Cloud: upload video → server GPU farm → large model. Here: **edge inference**, fixed vocab, no backhaul, bounded latency, privacy.

**Q58. “Information bottleneck?”**  
63 floats/frame is massive compression from ~150K pixels/frame — loses finger subtlety and non-manual signals (face grammar), acceptable for isolated lexical signs only.

**Q59. “Why not federated learning?”**  
Out of FYP scope; central offline training on WLASL sufficed.

**Q60. “If you had 6 more months?”**  
Signer-disjoint splits, phone-collected finetune set, INT8 quantization, NNAPI delegate, temporal transformer or BiLSTM with successful TFLite export, continuous sliding-window inference.

---

## H. Quick reference card

| Topic | Technical answer |
|-------|------------------|
| App stack | **RN/TS UI + Expo native shell (Kotlin) + TFLite C++ via JNI** |
| Sign model | **Conv1D temporal CNN**, input (30,63), not Conv2D |
| Hand model | **External Conv2D CNN** in `hand_landmark_lite.tflite` |
| Why not 2D on video | Cost, data, deploy size; landmarks factor the problem |
| Capture | **8 JPEG stills**, not video; pad to T=30 |
| Resolution | **224×224** hand input; burst quality 0.35 for speed |
| Training parity | Same hand TFLite + crop in Python extract and app |
| Runtime | Offline TFLite CPU; no cloud API |

---

*For presentation demo flow see `docs/DEMO_QA.md`. For setup see root `README.md`.*
