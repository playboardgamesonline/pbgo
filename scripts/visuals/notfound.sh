#!/usr/bin/env bash
# Draws the throw of the 404 and packs it for the site.
#   scripts/visuals/notfound.sh <work folder> [--pack]
# Needs `python` with `bpy` and `pillow` (docs/design/02-foundations/11-3d-visuals.md) and ffmpeg. `--pack` only packs the pictures that are drawn already.
# The way the dice move is `cast.json`, which `cast.py` makes: run it again only for another throw.
# Writes, in apps/web/src/components/not-found, throw.mp4 (the film), table.webp (the empty table, which the page shows until the film plays) and dice.webp (the dice at rest, larger than in the film and without the black over them).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${1:?a work folder}"
out="$here/../../apps/web/src/components/not-found"
python="${PYTHON:-python3}"
if [ "${2:-}" != "--pack" ]; then
  "$python" "$here/notfound.py" "$work/film" 1920 12
  last="$(ls "$work/film" | tail -1)"
  "$python" "$here/notfound.py" "$work/rest" 3600 64 "$((10#${last%.png}))" "$((10#${last%.png}))"
fi
# The throw begins on picture 24, 0.4 s: a whole picture, so that the page starts there at once. Safari reads the colours that the file says it has: those of the pictures, sRGB. The level is the one that phones of ten years ago play.
ffmpeg -loglevel error -y -framerate 60 -i "$work/film/%04d.png" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=iec61966-2-1" \
  -c:v libx264 -threads 4 -preset veryslow -crf 21 -refs 4 -level 4.2 -x264-params aq-mode=3 -force_key_frames 0.4 -movflags +faststart "$out/throw.mp4"
"$python" - "$work" "$out" <<'PY'
import sys
from pathlib import Path
from PIL import Image
work, out = sys.argv[1:]
Image.open(f"{work}/film/0024.png").convert("RGB").save(f"{out}/table.webp", quality=96, method=6)
Image.open(max(Path(work, "rest").glob("*.png"))).convert("RGB").crop((0, 250, 3600, 2160)).save(f"{out}/dice.webp", quality=96, method=6)
PY
ls -l "$out"
