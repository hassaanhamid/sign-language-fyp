#!/usr/bin/env python3
"""
Extract normalized (30, 63) hand-landmark sequences from WLASL videos.

DEPRECATED for the mobile app — uses MediaPipe, which does not match on-device
hand_landmark_lite. Use scripts/extract_landmarks_tflite.py instead.

  python scripts/extract_landmarks_npy.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np

from landmark_utils import normalize_sequence, sequence_windows
from wlasl_vocab import JSON_PATH, SEQUENCE_LENGTH, TARGET_CLASSES, VIDEOS_DIR

HOME = Path(r"C:\Users\Hassaan Okarci")
X_OUT = HOME / "X_data.npy"
Y_OUT = HOME / "y_data.npy"


def main() -> None:
    if not JSON_PATH.exists():
        sys.exit(f"WLASL JSON not found: {JSON_PATH}")

    mp_hands = mp.solutions.hands
    hands = mp_hands.Hands(
        static_image_mode=False,
        max_num_hands=1,
        min_detection_confidence=0.5,
    )

    content = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    target = set(TARGET_CLASSES)
    data: list[np.ndarray] = []
    labels: list[int] = []

    print(f"Extracting landmarks for {len(TARGET_CLASSES)} classes...")
    for entry in content:
        word = entry["gloss"]
        if word not in target:
            continue
        class_index = TARGET_CLASSES.index(word)
        print(f"  {word} ...", flush=True)

        for instance in entry["instances"]:
            video_path = VIDEOS_DIR / f"{instance['video_id']}.mp4"
            if not video_path.exists():
                continue

            cap = cv2.VideoCapture(str(video_path))
            raw_frames: list[np.ndarray] = []
            while cap.isOpened():
                ret, frame = cap.read()
                if not ret:
                    break
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                results = hands.process(frame_rgb)
                if results.multi_hand_landmarks:
                    frame_data = []
                    for lm in results.multi_hand_landmarks[0].landmark:
                        frame_data.extend([lm.x, lm.y, lm.z])
                    raw_frames.append(np.array(frame_data, dtype=np.float32))
            cap.release()

            if not raw_frames:
                continue

            for window in sequence_windows(raw_frames, SEQUENCE_LENGTH):
                normed = normalize_sequence(window)
                data.append(normed)
                labels.append(class_index)

    hands.close()

    if not data:
        sys.exit("No samples extracted. Check WLASL videos folder.")

    X = np.stack(data, axis=0).astype(np.float32)
    y = np.array(labels, dtype=np.int32)
    np.save(X_OUT, X)
    np.save(Y_OUT, y)
    print(f"Saved {X_OUT} shape {X.shape}")
    print(f"Saved {Y_OUT} shape {y.shape}")


if __name__ == "__main__":
    main()
