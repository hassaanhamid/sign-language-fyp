# SignSpeak (mobile)

Offline-first ASL assistant: **camera → text** and **text → sign display**.

See **[USER_SETUP.md](./USER_SETUP.md)** for the 3 steps you run on your PC.

## Tech (mobile-optimized)

- Expo 54 + dev client
- `expo-camera` + TensorFlow.js **Hand Pose** (landmarks, 63-dim)
- `react-native-fast-tflite` (your WLASL Conv1D model)
- No Flask / no cloud inference

## Project layout

- `app/index.tsx` — main UI
- `components/SignCamera.tsx` — sign → text pipeline
- `components/SignAnimation.tsx` — text → sign display
- `hooks/useHandDetector.ts` — MediaPipe hands via TF.js
- `hooks/useSignRecognizer.ts` — TFLite classifier
- `scripts/setup.ps1` — copies your `.tflite` from home folder
