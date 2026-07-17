#!/usr/bin/env python3
"""Write constants/labels.ts from scripts/wlasl_vocab.py TARGET_CLASSES."""

from __future__ import annotations

from pathlib import Path

from wlasl_vocab import TARGET_CLASSES, VOCAB_SIZE

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "constants" / "labels.ts"

lines = [
    "/**",
    " * Sign vocabulary and model constants.",
    " * AUTO-SYNCED from scripts/wlasl_vocab.py — run: python scripts/sync_labels_from_vocab.py",
    " *",
    " * ONE-HANDED MODE: single-hand signs only (matches on-device hand model).",
    " */",
    "export const SIGN_LABELS = [",
]
for w in TARGET_CLASSES:
    lines.append(f"  '{w}',")
lines += [
    "] as const;",
    "",
    "export type SignLabel = (typeof SIGN_LABELS)[number];",
    "",
    "export const SEQUENCE_LENGTH = 30;",
    "export const FEATURES_PER_FRAME = 63;",
    f"/** {VOCAB_SIZE}-way softmax — tune after retrain / phone finetune. */",
    "export const CONFIDENCE_THRESHOLD = 0.12;",
    "export const MIN_CONFIDENCE_MARGIN = 0.03;",
    "export const MIN_MOTION_FRAMES = 4;",
    "",
]

OUT.write_text("\n".join(lines), encoding="utf-8")
print(f"Wrote {len(TARGET_CLASSES)} labels to {OUT}")
