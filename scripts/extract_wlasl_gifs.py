"""
Extract short GIF clips from the WLASL dataset for Text → Sign in the app.

  python scripts/extract_wlasl_gifs.py

Source videos: ONLY WLASL (VIDEOS_DIR from wlasl_vocab.py).
Never reads data/phone_finetune/ — personal clips are for classifier finetune only.

Requires: pip install opencv-python-headless pillow
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
from PIL import Image

from wlasl_vocab import JSON_PATH, TARGET_CLASSES, VIDEOS_DIR

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "signs"
ASSETS_TS = ROOT / "constants" / "signAssets.ts"
PHONE_FINETUNE = ROOT / "data" / "phone_finetune"

MAX_SECONDS = 2.5
TARGET_WIDTH = 320
TARGET_FPS = 10


def pick_instance(instances: list) -> dict:
    for split in ("train", "val", "test"):
        for inst in instances:
            if inst.get("split") == split:
                return inst
    return instances[0]


def video_to_gif(src: Path, dst: Path) -> bool:
    cap = cv2.VideoCapture(str(src))
    if not cap.isOpened():
        return False

    fps = cap.get(cv2.CAP_PROP_FPS) or 25
    max_frames = int(MAX_SECONDS * fps)
    step = max(1, int(round(fps / TARGET_FPS)))
    frames: list[Image.Image] = []
    idx = 0
    read = 0

    while read < max_frames:
        ok, frame = cap.read()
        if not ok:
            break
        if idx % step == 0:
            h, w = frame.shape[:2]
            scale = TARGET_WIDTH / max(w, 1)
            nh, nw = int(h * scale), int(w * scale)
            resized = cv2.resize(frame, (nw, nh))
            rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
            frames.append(Image.fromarray(rgb))
        idx += 1
        read += 1

    cap.release()
    if not frames:
        return False

    dst.parent.mkdir(parents=True, exist_ok=True)
    duration_ms = int(1000 / TARGET_FPS)
    frames[0].save(
        dst,
        save_all=True,
        append_images=frames[1:],
        duration=duration_ms,
        loop=0,
        optimize=True,
    )
    return True


def write_sign_assets_ts(vocab: list[str], found: list[str]) -> None:
    found_set = set(found)
    lines = [
        "/**",
        " * Text→Sign assets — GIF paths and sentence parsing.",
        " * AUTO: scripts/extract_wlasl_gifs.py (WLASL dataset only — not phone_finetune).",
        " */",
        "import type { SignLabel } from './labels';",
        "import { SIGN_LABELS } from './labels';",
        "",
        "/** WLASL GIF clips under assets/signs/*.gif */",
        "export const SIGN_MEDIA: Partial<Record<SignLabel, number>> = {",
    ]
    for w in vocab:
        if w in found_set:
            lines.append(f"  {w}: require('../assets/signs/{w}.gif'),")
    lines += [
        "};",
        "",
        "export function normalizeWord(raw: string): string {",
        "  return raw.trim().toLowerCase().replace(/[^a-z]/g, '');",
        "}",
        "",
        "export function lookupSignWord(raw: string): SignLabel | undefined {",
        "  const w = normalizeWord(raw);",
        "  return SIGN_LABELS.includes(w as SignLabel) ? (w as SignLabel) : undefined;",
        "}",
        "",
        "export function parseSentence(text: string): SignLabel[] {",
        "  return text",
        "    .trim()",
        "    .toLowerCase()",
        "    .split(/\\s+/)",
        "    .map((t) => lookupSignWord(t))",
        "    .filter((w): w is SignLabel => w !== undefined);",
        "}",
        "",
    ]
    ASSETS_TS.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    if not JSON_PATH.exists():
        sys.exit(f"WLASL JSON not found: {JSON_PATH}")

    # Hard guarantee: never source GIFs from personal clips.
    if PHONE_FINETUNE.resolve() == VIDEOS_DIR.resolve():
        sys.exit("Refusing to run: WLASL VIDEOS_DIR points at phone_finetune.")

    print(f"GIF source (WLASL only): {VIDEOS_DIR}")
    print(f"Personal clips ignored:  {PHONE_FINETUNE}")
    print()

    data = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    by_gloss = {e["gloss"]: e for e in data}

    found: list[str] = []
    missing: list[str] = []
    for word in TARGET_CLASSES:
        entry = by_gloss.get(word)
        if not entry:
            print(f"[skip] {word}: not in WLASL")
            missing.append(word)
            continue
        inst = pick_instance(entry["instances"])
        vid = inst["video_id"]
        src = VIDEOS_DIR / f"{vid}.mp4"
        if not src.exists():
            print(f"[skip] {word}: missing {src.name}")
            missing.append(word)
            continue
        # Refuse any path outside WLASL videos dir.
        try:
            src.resolve().relative_to(VIDEOS_DIR.resolve())
        except ValueError:
            print(f"[skip] {word}: source outside WLASL videos dir")
            missing.append(word)
            continue
        dst = OUT_DIR / f"{word}.gif"
        print(f"[{word}] WLASL {src.name} -> {dst.name} ...", end=" ", flush=True)
        if video_to_gif(src, dst):
            kb = dst.stat().st_size // 1024
            print(f"OK ({kb} KB)")
            found.append(word)
        else:
            print("FAILED")
            missing.append(word)

    if found:
        write_sign_assets_ts(TARGET_CLASSES, found)
        print(f"\nWrote {len(found)} WLASL GIFs and updated constants/signAssets.ts")
        if missing:
            print(f"Missing/failed ({len(missing)}): {', '.join(missing)}")
    else:
        sys.exit("No GIFs created. Check WLASL videos folder.")


if __name__ == "__main__":
    main()
