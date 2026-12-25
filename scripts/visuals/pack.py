"""Packs the pictures of a clip in the sheet the site plays, and its first one alone: pack.py <folder of the pictures> <piece>."""

import sys
from pathlib import Path

from PIL import Image

# The width and the height of a picture of the sheet, in pixels.
CELL = {"die": (324, 630), "coin": (304, 304), "suits": (256, 256), "cards": (256, 256)}
# The two with the most to draw: the blur of the suits, the print of the cards.
QUALITY = {"suits": 60, "cards": 66}
COLUMNS = 8

folder, piece = Path(sys.argv[1]), sys.argv[2]
out = Path(__file__).resolve().parents[2] / "packages/ui/src/platform/title"
width, height = CELL[piece]
pictures = [Image.open(path).convert("RGBA").resize((width, height), Image.LANCZOS) for path in sorted(folder.glob("*.png"))]
sheet = Image.new("RGBA", (COLUMNS * width, -(-len(pictures) // COLUMNS) * height))
for i, picture in enumerate(pictures):
    sheet.paste(picture, (i % COLUMNS * width, i // COLUMNS * height))
sheet.save(out / f"{piece}.webp", quality=QUALITY.get(piece, 72), alpha_quality=76, method=6)
pictures[0].save(out / f"{piece}-still.webp", quality=86, method=6)
print(piece, len(pictures), "pictures", (out / f"{piece}.webp").stat().st_size // 1024, "KB")
