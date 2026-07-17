#!/usr/bin/env python3
"""
Step 3 — sanity check exported landmarks.tflite on saved windows.

Warns if classes have no data (misleading 90%+ accuracy on partial vocab).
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
    out_dim = int(interpreter.get_tensor(out["index"]).shape[-1])

    if out_dim != len(TARGET_CLASSES):
        sys.exit(
            f"Model outputs {out_dim} classes but TARGET_CLASSES has {len(TARGET_CLASSES)}.\n"
            "Re-run export after sync_labels + extract."
        )

    correct = 0
    per_class: dict[int, list[int]] = {i: [0, 0] for i in range(len(TARGET_CLASSES))}
    empty_classes: list[str] = []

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

    for i, word in enumerate(TARGET_CLASSES):
        if per_class[i][1] == 0:
            empty_classes.append(word)

    acc_all = correct / len(X) * 100 if len(X) else 0.0

    print(f"Offline accuracy (all windows): {acc_all:.1f}% ({correct}/{len(X)})")

    if empty_classes:
        print()
        print(f"WARNING: {len(empty_classes)} classes have NO samples in y_data:")
        print("  " + ", ".join(empty_classes[:12]) + ("..." if len(empty_classes) > 12 else ""))
        print()
        print("This usually means extract was run with OLD 50-class data but 80-class labels.")
        print("The high accuracy only reflects the ~50 classes that HAVE data.")
        print("Fix: audit_data.py -> full re-extract -> re-export.")
        print()

    # Accuracy only on classes that have at least one test window in this eval set
    labeled_indices = [i for i in range(len(TARGET_CLASSES)) if per_class[i][1] > 0]
    if labeled_indices:
        mask = np.isin(y, labeled_indices)
        sub_correct = 0
        for i in np.where(mask)[0]:
            seq = X[i : i + 1].astype(np.float32)
            interpreter.set_tensor(inp["index"], seq)
            interpreter.invoke()
            probs = interpreter.get_tensor(out["index"])[0]
            if int(np.argmax(probs)) == int(y[i]):
                sub_correct += 1
        sub_n = int(mask.sum())
        print(f"Accuracy on classes WITH data only: {sub_correct / sub_n * 100:.1f}% ({sub_correct}/{sub_n})")

    print("\nPer class:")
    for i, word in enumerate(TARGET_CLASSES):
        hit, total = per_class[i]
        if total == 0:
            print(f"  {word:14}   -- NO DATA --")
        else:
            print(f"  {word:14} {hit:4}/{total:4}  ({hit / total * 100:.0f}%)")

    if empty_classes:
        sys.exit(1)


if __name__ == "__main__":
    main()
