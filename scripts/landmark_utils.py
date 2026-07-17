"""Normalize landmarks and build 30-frame windows — must match lib/keypoints.ts."""

from __future__ import annotations

import numpy as np

SEQUENCE_LENGTH = 30
HAND_DIM = 63


def normalize_frame(frame: np.ndarray) -> np.ndarray:
    """Wrist-relative, scale-invariant 63-dim vector."""
    pts = frame.reshape(21, 3).astype(np.float32)
    wrist = pts[0].copy()
    pts -= wrist
    # Palm span: wrist → middle-finger MCP (index 9)
    scale = float(np.linalg.norm(pts[9]))
    if scale < 1e-4:
        scale = float(np.linalg.norm(pts[5])) or 1.0
    pts /= scale
    return pts.reshape(-1)


def normalize_sequence(seq: np.ndarray) -> np.ndarray:
    return np.stack([normalize_frame(f) for f in seq], axis=0)


def mirror_frame(frame: np.ndarray) -> np.ndarray:
    """Horizontal flip in wrist-relative space: x → −x (must match lib/keypoints.ts)."""
    out = frame.reshape(21, 3).copy()
    out[:, 0] = -out[:, 0]
    return out.reshape(-1)


def resample_sequence(frames: list[np.ndarray], length: int = SEQUENCE_LENGTH) -> np.ndarray:
    if not frames:
        raise ValueError("empty sequence")
    arr = np.stack(frames, axis=0)
    n = arr.shape[0]
    if n == 1:
        return np.repeat(arr, length, axis=0)
    if n == length:
        return arr
    out = np.zeros((length, arr.shape[1]), dtype=np.float32)
    for i in range(length):
        t = i / max(1, length - 1)
        src = t * (n - 1)
        lo = int(np.floor(src))
        hi = min(n - 1, lo + 1)
        frac = src - lo
        out[i] = arr[lo] * (1 - frac) + arr[hi] * frac
    return out


def sequence_windows(frames: list[np.ndarray], length: int = SEQUENCE_LENGTH) -> list[np.ndarray]:
    """Center + optional start/end crops for more training samples."""
    n = len(frames)
    if n < length:
        padded = frames + [frames[-1]] * (length - n)
        return [np.stack(padded, axis=0)]
    windows: list[np.ndarray] = []
    start = (n - length) // 2
    windows.append(np.stack(frames[start : start + length], axis=0))
    if n >= length + 10:
        windows.append(np.stack(frames[:length], axis=0))
        windows.append(np.stack(frames[-length:], axis=0))
    return windows
