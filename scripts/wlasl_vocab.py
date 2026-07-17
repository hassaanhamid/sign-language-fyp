"""Shared WLASL paths + vocabulary (must match constants/labels.ts).

ONE-HANDED MODE: pool contains only signs normally made with one dominant hand.
TARGET_CLASSES = top VOCAB_SIZE glosses with enough LOCAL .mp4 files on disk.

After changing VOCAB_SIZE or the pool, run:
  python scripts/sync_labels_from_vocab.py
"""

from __future__ import annotations

import json
from pathlib import Path

WLASL_ROOT = Path(
    r"D:\My Documents\University (MAJU)\FYP\Dataset\archive\wlasl-complete"
)
JSON_PATH = WLASL_ROOT / "WLASL_v0.3.json"
VIDEOS_DIR = WLASL_ROOT / "videos"

VOCAB_SIZE = 80
# Minimum WLASL videos present on disk to include a gloss (avoids 0/0 classes).
MIN_LOCAL_VIDEOS = 3

# Single-hand-dominant ASL glosses only.
ONE_HANDED_POOL = [
    "drink", "eat", "who", "candy", "cousin", "deaf", "fine", "no", "yes",
    "hearing", "man", "woman", "mother", "father", "boy", "girl", "aunt", "uncle",
    "black", "white", "red", "blue", "green", "yellow", "orange", "hot", "cool",
    "like", "cat", "dog", "bird", "apple", "water", "milk",
    "where", "what", "why", "when", "how",
    "sorry", "please", "hungry", "thirsty", "kiss", "summer", "bored",
    "understand", "know", "forget", "think", "dream", "go",
    "help", "before", "thin", "walk", "year", "all", "many", "now", "later",
    "can", "hat", "language", "shirt", "study", "tall", "finish", "bed", "fish",
    "pain", "bad", "good", "morning", "night", "day", "want", "need", "love",
    "read", "write", "stop", "wait", "name", "ask", "tell", "sick", "tired",
    "happy", "sad", "angry", "brother", "sister", "friend",
    "pink", "brown", "purple", "gray", "old", "young", "big", "small",
    "fast", "slow", "open", "close", "come", "leave", "show", "same", "different",
    "again", "never", "always", "maybe", "graduate",
]

SEQUENCE_LENGTH = 30


def _load_wlasl() -> list[dict]:
    if not JSON_PATH.exists():
        return []
    return json.loads(JSON_PATH.read_text(encoding="utf-8"))


def count_local_videos(gloss: str, content: list[dict]) -> int:
    """How many WLASL .mp4 files for this gloss exist on disk."""
    entry = next((e for e in content if e["gloss"] == gloss), None)
    if not entry:
        return 0
    n = 0
    for inst in entry["instances"]:
        if (VIDEOS_DIR / f"{inst['video_id']}.mp4").exists():
            n += 1
    return n


def build_target_classes(size: int = VOCAB_SIZE, min_local: int = MIN_LOCAL_VIDEOS) -> list[str]:
    """Top `size` one-handed glosses ranked by LOCAL video count (not JSON-only)."""
    pool = list(dict.fromkeys(ONE_HANDED_POOL))
    content = _load_wlasl()
    if not content:
        return pool[:size]

    scored: list[tuple[str, int]] = []
    for g in pool:
        n = count_local_videos(g, content)
        if n >= min_local:
            scored.append((g, n))
    scored.sort(key=lambda t: t[1], reverse=True)

    if len(scored) < size:
        print(
            f"WARNING: only {len(scored)} one-handed glosses have >={min_local} local videos "
            f"(wanted {size}). Download more WLASL videos or lower MIN_LOCAL_VIDEOS."
        )
    return [g for g, _ in scored[:size]]


TARGET_CLASSES = build_target_classes(VOCAB_SIZE)


def print_vocab_report() -> None:
    content = _load_wlasl()
    if not content:
        print("WLASL JSON not found:", JSON_PATH)
        return
    print(f"Vocabulary: {len(TARGET_CLASSES)} one-handed glosses (local videos >= {MIN_LOCAL_VIDEOS})\n")
    for i, w in enumerate(TARGET_CLASSES):
        n = count_local_videos(w, content)
        print(f"  {i:2d} {w:14s}  {n:3d} local mp4")


if __name__ == "__main__":
    print_vocab_report()
