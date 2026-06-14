#!/usr/bin/env python3
"""
Step 3 — sanity check exported landmarks.tflite on all saved windows.

Prints overall accuracy and per-class breakdown.
Run: python scripts/eval_offline.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

from wlasl_vocab import TARGET_CLASSES

HOME = Path(r"C:\Users\Hassaan Okarci")
X_PATH = HOME / "X_data.npy"
Y_PATH = HOME / "y_data.npy"
MODEL_PATH = HOME / "landmarks.tflite"


def main() -> None:
    if not X_PATH.exists() or not Y_PATH.exists():
        sys.exit("Run extract_landmarks_tflite.py first.")

    import tensorflow as tf

    X = np.load(X_PATH).astype(np.float32)
    y = np.load(Y_PATH)

    if not MODEL_PATH.exists():
        sys.exit(f"Missing {MODEL_PATH} — run export_landmarks_tflite.py")

    interpreter = tf.lite.Interpreter(model_path=str(MODEL_PATH))
    interpreter.allocate_tensors()
    inp = interpreter.get_input_details()[0]
    out = interpreter.get_output_details()[0]

    correct = 0
    per_class = {i: [0, 0] for i in range(len(TARGET_CLASSES))}

    for i in range(len(X)):
        seq = X[i : i + 1].astype(np.float32)
        interpreter.set_tensor(inp["index"], seq)
        interpreter.invoke()
        probs = interpreter.get_tensor(out["index"])[0]
        pred = int(np.argmax(probs))
        truth = int(y[i])
        if pred == truth:
            correct += 1
            per_class[truth][0] += 1
        per_class[truth][1] += 1

    acc = correct / len(X) * 100
    print(f"Offline accuracy: {acc:.1f}% ({correct}/{len(X)})")
    print("\nPer class:")
    for i, word in enumerate(TARGET_CLASSES):
        hit, total = per_class[i]
        pct = (hit / total * 100) if total else 0
        print(f"  {word:12} {hit:4}/{total:4}  ({pct:.0f}%)")


if __name__ == "__main__":
    main()
