#!/usr/bin/env python3
"""
Extract Path-A landmark windows from YOUR phone clips and merge into X/y_data.

Folder layout (gloss names must match TARGET_CLASSES / labels.ts):
  data/phone_finetune/<gloss>/<any>.mp4

These clips are for classifier training ONLY.
They are never used as Text→Sign GIFs (see extract_wlasl_gifs.py → WLASL only).

Run AFTER a full WLASL extract (so base X/y exist), then re-export:
  python scripts/extract_phone_clips.py
  python scripts/export_landmarks_tflite.py
  python scripts/eval_offline.py

Skips clips already recorded in data/phone_finetune/_extracted_receipt.json
so re-runs only add NEW / changed videos (no duplicate windows).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

from hand_preprocess import frame_bgr_to_hand_input, parse_hand_output
from landmark_utils import normalize_sequence, sequence_windows
from wlasl_vocab import TARGET_CLASSES

ROOT = Path(__file__).resolve().parent.parent
PHONE_ROOT = ROOT / "data" / "phone_finetune"
RECEIPT_PATH = PHONE_ROOT / "_extracted_receipt.json"
HAND_MODEL = ROOT / "assets" / "models" / "hand_landmark_lite.tflite"
HOME = Path(r"C:\Users\Hassaan Okarci")
X_PATH = HOME / "X_data.npy"
Y_PATH = HOME / "y_data.npy"

FRAME_STRIDE = 1
MAX_FRAMES = 120
TRAINING_AUGMENT_PASS = True
AUGMENT_CROP_JITTER = 0.04


def _load_interpreter(model_path: Path):
    try:
        from tflite_runtime.interpreter import Interpreter

        return Interpreter(model_path=str(model_path))
    except ImportError:
        import tensorflow as tf

        return tf.lite.Interpreter(model_path=str(model_path))


class HandRunner:
    def __init__(self, model_path: Path) -> None:
        self._interpreter = _load_interpreter(model_path)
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
    raw: list[np.ndarray] = []
    idx = 0
    while cap.isOpened() and len(raw) < MAX_FRAMES:
        ok, frame = cap.read()
        if not ok:
            break
        if idx % FRAME_STRIDE == 0:
            hand_in = frame_bgr_to_hand_input(
                frame,
                rng=rng,
                crop_jitter=AUGMENT_CROP_JITTER if rng is not None else 0.0,
            )
            vec = runner.run(hand_in)
            if vec is not None:
                raw.append(vec)
        idx += 1
    cap.release()
    return raw


def _clip_key(video_path: Path) -> str:
    st = video_path.stat()
    rel = video_path.resolve().relative_to(PHONE_ROOT.resolve()).as_posix()
    return f"{rel}|{st.st_size}|{int(st.st_mtime)}"


def _load_receipt() -> set[str]:
    if not RECEIPT_PATH.exists():
        return set()
    try:
        data = json.loads(RECEIPT_PATH.read_text(encoding="utf-8"))
        return set(data.get("processed", []))
    except Exception:
        return set()


def _save_receipt(keys: set[str]) -> None:
    RECEIPT_PATH.parent.mkdir(parents=True, exist_ok=True)
    RECEIPT_PATH.write_text(
        json.dumps({"processed": sorted(keys)}, indent=2),
        encoding="utf-8",
    )


def main() -> None:
    if not PHONE_ROOT.exists():
        sys.exit(
            f"Create folders under {PHONE_ROOT}\\<gloss>\\*.mp4\n"
            f"Gloss names must match labels (e.g. yellow, drink, yes)."
        )
    if not HAND_MODEL.exists():
        sys.exit(f"Missing {HAND_MODEL}")
    if not X_PATH.exists() or not Y_PATH.exists():
        sys.exit("Run extract_landmarks_tflite.py first so base X/y_data exist.")

    class_to_idx = {w: i for i, w in enumerate(TARGET_CLASSES)}
    runner = HandRunner(HAND_MODEL)
    new_X: list[np.ndarray] = []
    new_y: list[int] = []
    per_class: dict[str, int] = {}
    receipt = _load_receipt()
    newly_done: set[str] = set()

    # First successful run already merged yellow/candy/...; seed receipt if empty
    # so those clips are NOT double-merged when adding new words.
    seed_old = {
        "yellow",
        "candy",
        "cat",
        "happy",
        "brown",
        "same",
    }

    gloss_dirs = sorted(p for p in PHONE_ROOT.iterdir() if p.is_dir())
    if not gloss_dirs:
        sys.exit(f"No gloss folders in {PHONE_ROOT}")

    print("Phone clips → training only (NOT used for Text→Sign GIFs).")
    print(f"Receipt: {RECEIPT_PATH} ({len(receipt)} already processed keys)\n")

    for gloss_dir in gloss_dirs:
        gloss = gloss_dir.name.lower().strip()
        if gloss not in class_to_idx:
            print(f"  SKIP folder '{gloss_dir.name}' — not in TARGET_CLASSES")
            continue
        ci = class_to_idx[gloss]
        videos = sorted(
            list(gloss_dir.glob("*.mp4"))
            + list(gloss_dir.glob("*.mov"))
            + list(gloss_dir.glob("*.webm"))
        )
        if not videos:
            print(f"  {gloss}: no videos")
            continue

        to_run: list[Path] = []
        for video_path in videos:
            key = _clip_key(video_path)
            if key in receipt:
                continue
            # If no receipt yet, treat first-batch glosses as already merged.
            if not receipt and gloss in seed_old:
                newly_done.add(key)
                continue
            to_run.append(video_path)

        if not to_run:
            print(f"  {gloss}: all {len(videos)} clips already in training — skip")
            if gloss in seed_old and not receipt:
                for video_path in videos:
                    newly_done.add(_clip_key(video_path))
            continue

        print(f"  {gloss}: {len(to_run)} new of {len(videos)} clips…", flush=True)
        before = len(new_X)
        for video_path in to_run:
            key = _clip_key(video_path)
            raw = process_video(video_path, runner, rng=None)
            if not raw:
                print(f"      WARN no hand frames: {video_path.name}")
                continue
            for window in sequence_windows(raw):
                new_X.append(normalize_sequence(window))
                new_y.append(ci)
            if TRAINING_AUGMENT_PASS:
                aug_rng = np.random.default_rng(hash(video_path.name) % (2**32))
                raw_aug = process_video(video_path, runner, rng=aug_rng)
                for window in sequence_windows(raw_aug):
                    new_X.append(normalize_sequence(window))
                    new_y.append(ci)
            newly_done.add(key)
        added = len(new_X) - before
        per_class[gloss] = added
        print(f"      +{added} windows", flush=True)

    receipt |= newly_done
    _save_receipt(receipt)

    if not new_X:
        sys.exit(
            "No NEW phone windows to merge (all clips already processed).\n"
            "Add more/changed videos, or delete _extracted_receipt.json to force re-extract."
        )

    X_old = np.load(X_PATH)
    y_old = np.load(Y_PATH)
    X_new = np.stack(new_X, axis=0).astype(np.float32)
    y_new = np.array(new_y, dtype=np.int32)
    X = np.concatenate([X_old, X_new], axis=0)
    y = np.concatenate([y_old, y_new], axis=0)
    np.save(X_PATH, X)
    np.save(Y_PATH, y)

    print(f"\nMerged NEW phone data into {X_PATH}")
    print(f"  before: {len(X_old)}  added: {len(X_new)}  after: {len(X)}")
    for g, n in sorted(per_class.items(), key=lambda t: -t[1]):
        print(f"  {g}: +{n}")
    print("\nNext: python scripts\\export_landmarks_tflite.py")
    print("GIFs (WLASL only, separate step): python scripts\\extract_wlasl_gifs.py")


if __name__ == "__main__":
    main()
