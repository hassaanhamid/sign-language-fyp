#!/usr/bin/env python3
"""Check X_data / y_data vs TARGET_CLASSES — find empty classes and stale data."""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

from wlasl_vocab import TARGET_CLASSES, VOCAB_SIZE

HOME = Path(r"C:\Users\Hassaan Okarci")
X_PATH = HOME / "X_data.npy"
Y_PATH = HOME / "y_data.npy"


def main() -> None:
    if not Y_PATH.exists():
        sys.exit(f"Missing {Y_PATH} — run extract_landmarks_tflite.py first.")

    y = np.load(Y_PATH)
    unique = sorted(int(c) for c in np.unique(y))
    max_label = int(y.max()) if len(y) else -1

    print(f"TARGET_CLASSES in code: {len(TARGET_CLASSES)} (VOCAB_SIZE={VOCAB_SIZE})")
    print(f"y_data samples: {len(y)}")
    print(f"y label range: 0 .. {max_label}")
    print()

    empty: list[str] = []
    for i, word in enumerate(TARGET_CLASSES):
        n = int((y == i).sum())
        if n == 0:
            empty.append(word)
            print(f"  EMPTY  [{i:2d}] {word}")
        else:
            print(f"  OK     [{i:2d}] {word:14s} {n:5d} windows")

    print()
    if empty:
        print(f"PROBLEM: {len(empty)} classes have ZERO training windows.")
        print("Cause: usually X_data was extracted for fewer classes than labels.ts,")
        print("       or those glosses have no WLASL videos on disk.")
        print()
        print("Fix:")
        print("  1. python scripts\\wlasl_vocab.py          (check local video counts)")
        print("  2. python scripts\\sync_labels_from_vocab.py")
        print("  3. python scripts\\extract_landmarks_tflite.py   (FULL re-extract)")
        print("  4. python scripts\\export_landmarks_tflite.py")
        sys.exit(1)

    if max_label >= len(TARGET_CLASSES):
        print("PROBLEM: y contains labels outside TARGET_CLASSES range.")
        sys.exit(1)

    if len(unique) < len(TARGET_CLASSES):
        print(f"WARNING: only {len(unique)}/{len(TARGET_CLASSES)} class indices appear in y_data.")
        sys.exit(1)

    print("OK: every class has training data.")


if __name__ == "__main__":
    main()
