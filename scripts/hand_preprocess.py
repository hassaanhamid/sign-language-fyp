"""Frame preprocessing for hand_landmark_lite — must match lib/nativeHandLandmarks.ts at inference."""

from __future__ import annotations

import cv2
import numpy as np

HAND_INPUT_SIZE = 224
DECODE_MAX_SIDE = 256
CROP_RATIO = 0.85


def _center_crop_rgb(rgb: np.ndarray, crop_ratio: float = CROP_RATIO) -> np.ndarray:
    h, w = rgb.shape[:2]
    crop_side = int(min(h, w) * crop_ratio)
    y0 = (h - crop_side) // 2
    x0 = (w - crop_side) // 2
    return rgb[y0 : y0 + crop_side, x0 : x0 + crop_side]


def apply_training_color_jitter(
    rgb: np.ndarray,
    rng: np.random.Generator,
    *,
    brightness: float = 0.18,
    contrast: float = 0.15,
    saturation: float = 0.12,
) -> np.ndarray:
    """Simulate lighting / camera auto-exposure — training only, not used on phone."""
    out = rgb.astype(np.float32)
    # brightness
    out = out * (1.0 + rng.uniform(-brightness, brightness))
    # contrast around mid-gray
    out = (out - 127.5) * (1.0 + rng.uniform(-contrast, contrast)) + 127.5
    # saturation (RGB)
    gray = out.mean(axis=2, keepdims=True)
    sat = 1.0 + rng.uniform(-saturation, saturation)
    out = gray + (out - gray) * sat
    return np.clip(out, 0, 255).astype(np.uint8)


def apply_training_blur(rgb: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Mild blur — soft focus / motion."""
    if rng.random() > 0.35:
        return rgb
    k = int(rng.choice([3, 5]))
    return cv2.GaussianBlur(rgb, (k, k), 0)


def apply_training_noise(rgb: np.ndarray, rng: np.random.Generator, sigma: float = 8.0) -> np.ndarray:
    """Sensor / compression noise."""
    if rng.random() > 0.4:
        return rgb
    noise = rng.normal(0, sigma, rgb.shape).astype(np.float32)
    return np.clip(rgb.astype(np.float32) + noise, 0, 255).astype(np.uint8)


def augment_rgb_for_training(rgb: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Compose jitter + blur + noise. Call only during dataset extraction."""
    out = apply_training_color_jitter(rgb, rng)
    out = apply_training_blur(out, rng)
    out = apply_training_noise(out, rng)
    return out


def frame_bgr_to_hand_input(
    frame_bgr: np.ndarray,
    *,
    rng: np.random.Generator | None = None,
    crop_jitter: float = 0.0,
) -> np.ndarray:
    """BGR frame -> float32 (224, 224, 3) in [-1, 1]. Matches app when rng is None."""
    rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    if rng is not None:
        rgb = augment_rgb_for_training(rgb, rng)

    h, w = rgb.shape[:2]
    longest = max(h, w)
    if longest > DECODE_MAX_SIDE:
        scale = DECODE_MAX_SIDE / longest
        rgb = cv2.resize(
            rgb,
            (max(1, int(round(w * scale))), max(1, int(round(h * scale)))),
            interpolation=cv2.INTER_LINEAR,
        )

    crop_ratio = CROP_RATIO
    if rng is not None and crop_jitter > 0:
        crop_ratio = float(np.clip(CROP_RATIO + rng.uniform(-crop_jitter, crop_jitter), 0.72, 0.92))

    crop = _center_crop_rgb(rgb, crop_ratio)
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
