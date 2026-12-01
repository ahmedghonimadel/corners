"""Render the animated Corners home hero from the brand artwork.

The loop (about 4 s): the two corner brackets breathe outwards and back, a soft
cream glow pulses behind the wordmark, and a band of light sweeps across the
letters. Output: animated WebP for desktop and mobile in web/public/brand/.

Usage (from the repo root): python tools/brand/render-hero.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "web/public/brand/corners-original.png"
OUT = ROOT / "web/public/brand"

BG = np.array([64, 1, 18], dtype=float)
CREAM = np.array([254, 240, 213], dtype=float)
FRAMES = 48
FRAME_MS = 85


def luminance(a: np.ndarray) -> np.ndarray:
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def load_alpha() -> np.ndarray:
    a = np.asarray(Image.open(SRC).convert("RGB"), dtype=float)
    return np.clip((luminance(a) - luminance(BG)) / (luminance(CREAM) - luminance(BG)), 0, 1)


def split_brackets(alpha: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Letters span roughly x 180..1080, y 551..664 in the 1254px artwork."""
    h, w = alpha.shape
    yy, xx = np.mgrid[0:h, 0:w]
    outside_letters = (xx < 172) | (xx > 1092) | (yy < 540) | (yy > 676)
    left = alpha * (outside_letters & (xx < w / 2))
    right = alpha * (outside_letters & (xx >= w / 2))
    letters = alpha * ~outside_letters
    return letters, left, right


def shift(a: np.ndarray, dx: int, dy: int) -> np.ndarray:
    out = np.zeros_like(a)
    h, w = a.shape
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    out[yd, xd] = a[ys, xs]
    return out


def blur(a: np.ndarray, radius: float) -> np.ndarray:
    img = Image.fromarray((a * 255).astype("uint8"))
    return np.asarray(img.filter(ImageFilter.GaussianBlur(radius)), dtype=float) / 255


def render_square(letters, left, right, glow_base, t: float) -> Image.Image:
    """One 1254x1254 frame at loop position t in [0, 1)."""
    h, w = letters.shape
    wave = 0.5 - 0.5 * np.cos(2 * np.pi * t)  # 0 -> 1 -> 0

    # Corners breathe: up to 14px out along the diagonal, then back.
    d = int(round(14 * wave))
    brackets = shift(left, -d, -d) + shift(right, d, d)

    # Light sweep across the letters during the first half of the loop.
    xx = np.arange(w)[None, :]
    yy = np.arange(h)[:, None]
    progress = np.clip((t - 0.08) / 0.5, 0, 1)
    centre = 120 + progress * (1134 - 120 + 240) - 120
    band = np.exp(-(((xx + (yy - 600) * 0.35) - centre) / 55.0) ** 2)
    band = band * (0 < progress < 1)

    # Glow pulses with the same wave.
    glow = glow_base * (0.25 + 0.55 * wave)

    rgb = np.broadcast_to(BG, (h, w, 3)).copy()
    # Soft vignette light behind the logo, breathing gently.
    radial = np.exp(-(((xx - w / 2) / 380) ** 2 + ((yy - h / 2) / 240) ** 2))
    rgb += (np.array([110, 30, 45]) - BG) * (radial * (0.28 + 0.12 * wave))[..., None]
    rgb += (CREAM - rgb) * (glow * 0.55)[..., None]

    ink = np.clip(letters + brackets, 0, 1)
    shine = CREAM + (np.array([255, 255, 250]) - CREAM) * band[..., None]
    rgb = rgb * (1 - ink[..., None]) + shine * ink[..., None]
    return Image.fromarray(np.clip(rgb, 0, 255).astype("uint8"))


def main() -> None:
    alpha = load_alpha()
    letters, left, right = split_brackets(alpha)
    glow_base = np.clip(blur(alpha, 18) * 1.6, 0, 1)

    squares = [render_square(letters, left, right, glow_base, i / FRAMES) for i in range(FRAMES)]

    for name, (w, h), size in (
        ("corners-hero-desktop.webp", (2100, 960), 960),
        ("corners-hero-mobile.webp", (960, 1440), 960),
    ):
        frames = []
        for sq in squares:
            canvas = Image.new("RGB", (w, h), tuple(int(v) for v in BG))
            s = sq.resize((size, size), Image.LANCZOS)
            canvas.paste(s, ((w - size) // 2, (h - size) // 2))
            frames.append(canvas)
        frames[0].save(
            OUT / name,
            save_all=True,
            append_images=frames[1:],
            duration=FRAME_MS,
            loop=0,
            quality=82,
            method=6,
        )
        print(name, (OUT / name).stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
