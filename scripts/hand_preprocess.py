"""Frame preprocessing for hand_landmark_lite — must match lib/nativeHandLandmarks.ts."""

from __future__ import annotations

import cv2
import numpy as np

HAND_INPUT_SIZE = 224
DECODE_MAX_SIDE = 256
CROP_RATIO = 0.85


def frame_bgr_to_hand_input(frame_bgr: np.ndarray) -> np.ndarray:
    """BGR frame -> float32 (224, 224, 3) in [-1, 1]."""
    rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    h, w = rgb.shape[:2]
    longest = max(h, w)
    if longest > DECODE_MAX_SIDE:
        scale = DECODE_MAX_SIDE / longest
        rgb = cv2.resize(
            rgb,
            (max(1, int(round(w * scale))), max(1, int(round(h * scale)))),
            interpolation=cv2.INTER_LINEAR,
        )

    h, w = rgb.shape[:2]
    crop_side = int(min(h, w) * CROP_RATIO)
    y0 = (h - crop_side) // 2
    x0 = (w - crop_side) // 2
    crop = rgb[y0 : y0 + crop_side, x0 : x0 + crop_side]
    resized = cv2.resize(crop, (HAND_INPUT_SIZE, HAND_INPUT_SIZE), interpolation=cv2.INTER_LINEAR)
    return resized.astype(np.float32) / 127.5 - 1.0


def parse_hand_output(output: np.ndarray) -> np.ndarray | None:
    flat = np.asarray(output).reshape(-1)
    if flat.size < 63:
        return None
    energy = float(np.abs(flat[0:63:3]).sum() + np.abs(flat[1:63:3]).sum())
    if energy < 0.05:
        return None
    return flat[:63].astype(np.float32)
