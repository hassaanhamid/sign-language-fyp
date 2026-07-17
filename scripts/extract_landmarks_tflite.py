#!/usr/bin/env python3
"""
Step 1 of retrain — extract (30, 63) sequences from WLASL videos.

Uses hand_landmark_lite.tflite + same crop as the app (hand_preprocess.py).
Output: C:\\Users\\Hassaan Okarci\\X_data.npy and y_data.npy

Run: python scripts/extract_landmarks_tflite.py  (use .venv-ml — see RETRAIN.md)
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np

from hand_preprocess import frame_bgr_to_hand_input, parse_hand_output
from landmark_utils import normalize_sequence, sequence_windows
from wlasl_vocab import JSON_PATH, TARGET_CLASSES, VIDEOS_DIR

ROOT = Path(__file__).resolve().parent.parent
HAND_MODEL = ROOT / "assets" / "models" / "hand_landmark_lite.tflite"
HOME = Path(r"C:\Users\Hassaan Okarci")
X_OUT = HOME / "X_data.npy"
Y_OUT = HOME / "y_data.npy"

# Every Nth frame — stride 1 = denser motion (slower extract, better accuracy).
FRAME_STRIDE = 1
MAX_FRAMES_PER_VIDEO = 120

# Training-only: extra pass per video with brightness/blur/noise/crop jitter (not on phone).
TRAINING_AUGMENT_PASS = True
AUGMENT_CROP_JITTER = 0.04


def _load_tflite_interpreter(model_path: Path):
    """Load TFLite interpreter. On Windows use TensorFlow (tflite-runtime has no wheels)."""
    try:
        from tflite_runtime.interpreter import Interpreter

        return Interpreter(model_path=str(model_path))
    except ImportError:
        pass

    try:
        import tensorflow as tf

        return tf.lite.Interpreter(model_path=str(model_path))
    except Exception as exc:
        msg = str(exc)
        if "numpy.dtype size changed" in msg or "h5py" in msg.lower():
            sys.exit(
                "NumPy / h5py mismatch (Anaconda + pip TensorFlow).\n\n"
                "Use the project ML venv:\n"
                "  powershell -ExecutionPolicy Bypass -File .\\scripts\\setup-ml-env.ps1\n"
                "  .\\.venv-ml\\Scripts\\activate\n"
                "  python scripts\\extract_landmarks_tflite.py"
            )
        raise


class HandRunner:
    def __init__(self, model_path: Path) -> None:
        self._interpreter = _load_tflite_interpreter(model_path)
        self._interpreter.allocate_tensors()
        self._in = self._interpreter.get_input_details()[0]
        self._out = self._interpreter.get_output_details()[0]
        self._buf = np.zeros((1, 224, 224, 3), dtype=np.float32)

    def run(self, hand_input: np.ndarray) -> np.ndarray | None:
        self._buf[0] = hand_input
        self._interpreter.set_tensor(self._in["index"], self._buf)
        self._interpreter.invoke()
        out = self._interpreter.get_tensor(self._out["index"])
        return parse_hand_output(out)


def process_video(
    video_path: Path,
    runner: HandRunner,
    rng: np.random.Generator | None = None,
) -> list[np.ndarray]:
    cap = cv2.VideoCapture(str(video_path))
    raw_frames: list[np.ndarray] = []
    frame_idx = 0
    while cap.isOpened() and len(raw_frames) < MAX_FRAMES_PER_VIDEO:
        ret, frame = cap.read()
        if not ret:
            break
        if frame_idx % FRAME_STRIDE == 0:
            hand_in = frame_bgr_to_hand_input(
                frame,
                rng=rng,
                crop_jitter=AUGMENT_CROP_JITTER if rng is not None else 0.0,
            )
            vec = runner.run(hand_in)
            if vec is not None:
                raw_frames.append(vec)
        frame_idx += 1
    cap.release()
    return raw_frames


def main() -> None:
    if not JSON_PATH.exists():
        sys.exit(f"WLASL JSON not found: {JSON_PATH}")
    if not HAND_MODEL.exists():
        sys.exit(
            f"Missing {HAND_MODEL}\n"
            "Run: powershell -ExecutionPolicy Bypass -File .\\scripts\\setup.ps1"
        )

    runner = HandRunner(HAND_MODEL)
    target = set(TARGET_CLASSES)
    data: list[np.ndarray] = []
    labels: list[int] = []

    print(f"Extracting TFLite landmarks for {len(TARGET_CLASSES)} classes...")
    print(f"Classes: {', '.join(TARGET_CLASSES)}")
    print(f"Hand model: {HAND_MODEL}")
    print(f"Frame stride: every {FRAME_STRIDE}, max {MAX_FRAMES_PER_VIDEO} frames/video")
    print(f"Training augment pass: {TRAINING_AUGMENT_PASS} (lighting/blur/noise — not on phone)\n")

    content = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    t0 = time.time()

    for entry in content:
        word = entry["gloss"]
        if word not in target:
            continue
        class_index = TARGET_CLASSES.index(word)
        instances = entry["instances"]
        print(f"  {word} ({len(instances)} videos)...", flush=True)

        for n, instance in enumerate(instances, start=1):
            video_path = VIDEOS_DIR / f"{instance['video_id']}.mp4"
            if not video_path.exists():
                continue

            raw_frames = process_video(video_path, runner, rng=None)
            if not raw_frames:
                continue

            for window in sequence_windows(raw_frames):
                data.append(normalize_sequence(window))
                labels.append(class_index)

            if TRAINING_AUGMENT_PASS:
                aug_rng = np.random.default_rng(hash(instance["video_id"]) % (2**32))
                raw_aug = process_video(video_path, runner, rng=aug_rng)
                for window in sequence_windows(raw_aug):
                    data.append(normalize_sequence(window))
                    labels.append(class_index)

            if n == 1 or n % 10 == 0 or n == len(instances):
                print(f"      {n}/{len(instances)} videos, {len(data)} windows so far", flush=True)

    if not data:
        sys.exit("No samples extracted. Check WLASL videos and hand model.")

    X = np.stack(data, axis=0).astype(np.float32)
    y = np.array(labels, dtype=np.int32)
    np.save(X_OUT, X)
    np.save(Y_OUT, y)
    elapsed = time.time() - t0
    print(f"\nDone in {elapsed / 60:.1f} min")
    print(f"Saved {X_OUT} shape {X.shape}")
    print(f"Saved {Y_OUT} shape {y.shape}")
    for i, word in enumerate(TARGET_CLASSES):
        count = int((y == i).sum())
        print(f"  {word}: {count} windows")

    empty = [TARGET_CLASSES[i] for i in range(len(TARGET_CLASSES)) if int((y == i).sum()) == 0]
    if empty:
        print(f"\nERROR: {len(empty)} classes have ZERO windows: {', '.join(empty[:8])}...")
        print("Run: python scripts\\wlasl_vocab.py  then sync_labels and re-extract.")
        sys.exit(1)


if __name__ == "__main__":
    main()
