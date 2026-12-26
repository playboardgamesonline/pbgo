"""The lights of a scene as small pictures that a page can fade: what `ChristmasNight` (apps/web/src/components/auth-backdrop.tsx) lays over its fir.

    python3 lights.py <folder> <out>          (Pillow and NumPy, no Blender)

<folder> holds, for `ordinateur` and `telephone`, the scene with everything out (`fond-noel-<size>-eteint.webp`) and its lights on black, half as large (`-guirlande-a`, `-guirlande-b`, `-etoile`).
A layer as large as the window, blended with `screen` and faded all the time, halved the frame rate of the page. So each light is cut to the box it lies in and its black becomes transparency, which a browser fades for next to nothing. The halo of the
star is as wide as the sky: what lies far from the star goes into the scene, still, and only its heart is a light. The scene is made a black night on the way (`night`, the owner, 2026-12-26: no more midnight blue). The boxes are written in the component too, in percentages of the scene.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SIZES = {"ordinateur": "wide", "telephone": "tall"}
BULBS = {"wide": (0.74, 0.36, 0.92, 0.79), "tall": (0.69, 0.82, 0.91, 0.95)}
# How much of its light the scene keeps, and how much the halo of the star
LIGHT, HALO = 0.62, 0.6
STAR = {"wide": (0.72, 0.14, 0.93, 0.5), "tall": (0.61, 0.72, 0.99, 0.91)}


def load(path):
    return np.asarray(Image.open(path).convert("RGB")).astype(np.float32) / 255


def cut(light, box):
    """The light inside its box, black as transparency."""
    height, width = light.shape[:2]
    left, top, right, bottom = (round(v * s) for v, s in zip(box, (width, height, width, height)))
    part = light[top:bottom, left:right]
    alpha = part.max(axis=2, keepdims=True)
    colour = part / np.maximum(alpha, 1 / 255)
    return Image.fromarray((np.concatenate([colour, alpha], axis=2) * 255).round().astype(np.uint8), "RGBA")


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def heart(star, box):
    """How much of the star's light is its heart, from 0 to 1: only what is bright, and nothing on the sides of its box. The faint light stays in the scene, since a transparency of a few levels is rounded by the browser and draws rings in the sky."""
    height, width = star.shape[:2]
    x = (np.arange(width) / width - (box[0] + box[2]) / 2) / ((box[2] - box[0]) / 2)
    y = (np.arange(height) / height - (box[1] + box[3]) / 2) / ((box[3] - box[1]) / 2)
    inside = smooth((1 - np.sqrt(x[None, :] ** 2 + y[:, None] ** 2)) * 3)
    return (inside * smooth((star.max(axis=2) - 0.08) / 0.2))[..., None].astype(np.float32)


def night(scene):
    """The scene as a black night: the sky and the snow, blue in the render, lose their colour, the fir and the pieces keep theirs, and everything is dimmed by the same amount, so that nothing has a pale edge. A grain of less than a level hides the bands of so dark a gradient."""
    high, low = scene.max(axis=2), scene.min(axis=2)
    saturation = (high - low) / np.maximum(high, 1 / 255)
    # Blue, and either faded as snow is or too dark to be a piece: a blue die is neither
    ground = smooth((scene[..., 2] - scene[..., 0]) / 0.02) * smooth((scene[..., 2] - scene[..., 1]) / 0.012) * np.maximum(1 - smooth((saturation - 0.62) / 0.16), 1 - smooth((high - 0.09) / 0.06))
    mask = Image.fromarray((ground * 255).round().astype(np.uint8)).filter(ImageFilter.GaussianBlur(scene.shape[1] / 1400))
    ground = (np.asarray(mask).astype(np.float32) / 255)[..., None]
    grey = (scene @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    graded = (scene + (grey - scene) * 0.88 * ground) * LIGHT
    grain = np.random.default_rng(1).uniform(-0.5, 0.5, scene.shape[:2]).astype(np.float32)[..., None] / 255
    return np.clip(graded + grain, 0, 1)


def main(folder, out):
    for size, name in SIZES.items():
        scene = load(folder / f"fond-noel-{size}-eteint.webp")
        star = load(folder / f"fond-noel-{size}-etoile.webp")
        near = heart(star, STAR[name])
        halo = Image.fromarray((star * (1 - near) * 255).round().astype(np.uint8)).resize(scene.shape[1::-1], Image.BICUBIC)
        lit = 1 - (1 - night(scene)) * (1 - np.asarray(halo).astype(np.float32) / 255 * HALO)
        Image.fromarray((lit * 255).round().astype(np.uint8)).save(out / f"christmas-{name}.webp", quality=88, method=6)
        cut(star * near, STAR[name]).save(out / f"christmas-{name}-star.webp", quality=85, method=6)
        for half in "ab":
            cut(load(folder / f"fond-noel-{size}-guirlande-{half}.webp"), BULBS[name]).save(out / f"christmas-{name}-bulbs-{half}.webp", quality=85, method=6)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
