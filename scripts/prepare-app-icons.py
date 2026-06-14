#!/usr/bin/env python3
"""Generate Expo launcher/splash PNGs from assets/signspeak-logo.png (white background)."""

from __future__ import annotations

import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("pip install pillow")

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "images"
BG = (255, 255, 255)  # white launcher / splash background


def resolve_logo_src() -> Path:
    for name in ("signspeak-logo-white.png", "signspeak-logo.png"):
        path = ROOT / "assets" / name
        if path.exists():
            return path
    sys.exit(f"Missing logo in {ROOT / 'assets'} (signspeak-logo.png)")


def fit_square(img: Image.Image, size: int, pad: float = 0.12) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (*BG, 255))
    inner = int(size * (1 - 2 * pad))
    copy = img.convert("RGBA")
    copy.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    x = (size - copy.width) // 2
    y = (size - copy.height) // 2
    canvas.paste(copy, (x, y), copy)
    return canvas


def save_ui_logo(img: Image.Image) -> None:
    """In-app header logo on white (JPEG avoids AAPT PNG issues on Windows)."""
    copy = img.convert("RGBA")
    bg = Image.new("RGBA", copy.size, (255, 255, 255, 255))
    bg.paste(copy, mask=copy.split()[3])
    rgb = bg.convert("RGB")
    max_w = 200
    if rgb.width > max_w:
        ratio = max_w / rgb.width
        rgb = rgb.resize((max_w, int(rgb.height * ratio)), Image.Resampling.LANCZOS)
    rgb.save(OUT / "signspeaklogo.jpg", format="JPEG", quality=92)
    for name in ("signspeak-logo.png", "signspeaklogo.png"):
        legacy = OUT / name
        if legacy.exists():
            legacy.unlink()


def main() -> None:
    logo_src = resolve_logo_src()
    OUT.mkdir(parents=True, exist_ok=True)
    logo = Image.open(logo_src).convert("RGBA")

    save_ui_logo(logo)

    icon = fit_square(logo, 1024)
    icon.save(OUT / "icon.png", optimize=True)
    icon.save(OUT / "android-icon-foreground.png", optimize=True)

    splash = fit_square(logo, 512, pad=0.08)
    splash.save(OUT / "splash-icon.png", optimize=True)
    fit_square(logo, 48, pad=0.1).save(OUT / "favicon.png", optimize=True)

    print(f"Icons written to {OUT} (white background, source: {logo_src.name})")


if __name__ == "__main__":
    main()
