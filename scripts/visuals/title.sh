#!/usr/bin/env bash
# Draws the four pieces of the home's title and packs them for the site.
#   scripts/visuals/title.sh <work folder> [--pack]
# Needs `python` with `bpy` and `pillow` (docs/design/02-foundations/11-3d-visuals.md) and ffmpeg. `--pack` only packs the pictures that are drawn already.
# The way the die moves is `throw.json`, which `throw.py` makes: run it again only for another throw.
# Writes packages/ui/src/platform/title/<piece>.webp (the sheet that `title-clips.ts` reads) and <piece>-still.webp, and, in the work folder, <piece>.webm and <piece>.mov: the same clips as videos with transparency.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${1:?a work folder}"
python="${PYTHON:-python3}"
for piece in die coin suits cards; do
  if [ "${2:-}" != "--pack" ]; then "$python" "$here/title.py" "$piece" "$work/$piece"; fi
  "$python" "$here/pack.py" "$work/$piece" "$piece"
  ffmpeg -loglevel error -y -framerate 30 -i "$work/$piece/%04d.png" -c:v libvpx-vp9 -pix_fmt yuva420p -crf 18 -b:v 0 "$work/$piece.webm"
  ffmpeg -loglevel error -y -framerate 30 -i "$work/$piece/%04d.png" -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le "$work/$piece.mov"
done
