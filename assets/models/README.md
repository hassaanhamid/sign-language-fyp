# Model files (committed to Git)

| File | Role |
|------|------|
| `sign_model.tflite` | 15-class sign classifier — input shape `(1, 30, 63)` |
| `hand_landmark_lite.tflite` | MediaPipe hand landmark detector — input `(1, 224, 224, 3)` |

If missing after clone, run from project root:

```powershell
.\scripts\setup.ps1
```

Setup verifies existing files or downloads / copies them.
