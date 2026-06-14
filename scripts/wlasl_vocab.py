"""Shared WLASL paths + 15-class vocabulary (must match constants/labels.ts)."""

from __future__ import annotations

from pathlib import Path

WLASL_ROOT = Path(
    r"D:\My Documents\University (MAJU)\FYP\Dataset\archive\wlasl-complete"
)
JSON_PATH = WLASL_ROOT / "WLASL_v0.3.json"
VIDEOS_DIR = WLASL_ROOT / "videos"

# Top 15 by WLASL instance count — must match constants/labels.ts order.
TARGET_CLASSES = [
    "book",
    "drink",
    "computer",
    "before",
    "chair",
    "go",
    "clothes",
    "who",
    "candy",
    "cousin",
    "deaf",
    "fine",
    "help",
    "no",
    "yes",
]

SEQUENCE_LENGTH = 30
