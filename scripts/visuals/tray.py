"""The still over the title of the sign-up card: cards, a bag, dice, pawns and coins on a round tray, in the light of the model scene, on a transparent ground.

python scripts/visuals/tray.py <file.png> [width] [samples]
"""

import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit

# What the picture shows, in units: from side to side, and from its foot to its top.
WIDE, HIGH = 6.6, 5.9


def put(piece, x, y, turn=0, size=1.0):
    """A piece on the tray, turned (degrees) about its foot."""
    piece.location = (x, y, 0)
    piece.scale = (size,) * 3
    piece.rotation_euler = (0, 0, math.radians(turn))


def tray():
    """A navy disc with a gold rim, its top at the height of zero."""
    navy = kit._principled("tray", "#122a6b", 0.30, 0, 0.5)
    outline = [(0.001, -0.55), (2.85, -0.55), (2.97, -0.5), (3.0, -0.4), (3.0, -0.14), (2.97, -0.04), (2.85, 0), (0.001, 0)]
    kit._lathe("tray", outline, navy, 160)
    kit._lathe("rim", [(2.95, -0.36), (3.04, -0.34), (3.06, -0.27), (3.04, -0.20), (2.95, -0.18)], kit.material("gold"), 160, None, True)


def scene():
    kit.start()
    tray()
    put(kit.bag(), 0.15, 0.75, 8, 2.05)
    put(kit.card("spade", 2.3, 14), -1.25, 0.55, 16)
    put(kit.card("heart", 2.3, 8), 1.42, 0.6, -4)
    put(kit.die("red", 5), -0.95, -1.2, 28, 1.15)
    put(kit.die("white", 6), 0.48, -1.6, -24)
    put(kit.die("blue", 3), 1.75, -0.75, 16, 0.9)
    put(kit.pawn("green"), 1.95, -1.75, 0, 1.1)
    put(kit.pawn("white"), -2.1, -1.0, 0, 1.15)
    put(kit.coin("gold"), -1.35, -2.15, 0, 1.25)
    put(kit.tokens(["blue", "white", "red"]), -0.3, -2.45)
    kit.light((0, 0, 1.2), 1.7)
    kit.camera(where=(-1.2, -24, 6.4), look=(0, 0, 1.45), lens=100)
    camera = bpy.context.scene.camera.data
    camera.dof.use_dof = False
    camera.sensor_width = 36
    camera.lens = 36 * 24.5 / WIDE


if __name__ == "__main__":
    out = Path(sys.argv[1]).resolve()
    width, samples = (int(value) for value in (sys.argv[2:4] + ["960", "64"][len(sys.argv) - 2 :]))
    scene()
    bpy.context.scene.render.film_transparent = True
    bpy.context.scene.render.image_settings.color_mode = "RGBA"
    kit.render(out, width, round(width * HIGH / WIDE), samples)
