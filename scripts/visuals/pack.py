"""Packs the pictures of a clip in the sheet the site plays, and its first one alone: pack.py <folder of the pictures> <piece>."""

import sys
from pathlib import Path

from PIL import Image

CELL = {"die": 224, "coin": 224, "suits": 288, "cards": 240}
# The backs of the cards are a fine lattice, the dearest of the four to keep.
QUALITY = {"cards": 60}
COLUMNS = 8

folder, piece = Path(sys.argv[1]), sys.argv[2]
out = Path(__file__).resolve().parents[2] / "packages/ui/src/platform/title"
cell = CELL[piece]
pictures = [Image.open(path).convert("RGBA").resize((cell, cell), Image.LANCZOS) for path in sorted(folder.glob("*.png"))]
sheet = Image.new("RGBA", (COLUMNS * cell, -(-len(pictures) // COLUMNS) * cell))
for i, picture in enumerate(pictures):
    sheet.paste(picture, (i % COLUMNS * cell, i // COLUMNS * cell))
sheet.save(out / f"{piece}.webp", quality=QUALITY.get(piece, 72), alpha_quality=80, method=6)
pictures[0].save(out / f"{piece}-still.webp", quality=86, method=6)
print(piece, len(pictures), "pictures", (out / f"{piece}.webp").stat().st_size // 1024, "KB")
