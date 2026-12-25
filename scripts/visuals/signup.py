"""The still over the title of the sign-up card: the two cards of the home's title, a bag, dice and pawns standing on its gold coin, on a transparent ground.

python scripts/visuals/signup.py <file.png> [width] [samples]
"""

import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit
import title

# What the picture shows, in units: from side to side, and from its foot to its top.
WIDE, HIGH = 6.6, 5.9
# How many times the coin of the title is enlarged: the pieces stand on it.
COIN = 5


def drawn(make):
    """What a piece of the title leaves in the scene on its first picture: the objects that hang from nothing, still."""
    before = set(bpy.data.objects)
    make()
    bpy.context.scene.frame_set(0)
    pieces = [made for made in bpy.data.objects if made not in before and made.parent is None]
    for piece in pieces:
        piece.animation_data_clear()
    return pieces


def ground(x, y):
    """The height of the coin at a place: its face is a very shallow dish (`title.coin`)."""
    return COIN * (0.009 + 0.046 * min(1, math.hypot(x, y) / (0.5 * COIN)) ** 2)


def put(piece, x, y, turn=0, size=1.0):
    """A piece on the coin, turned (degrees) about its foot."""
    piece.location = (x, y, ground(x, y))
    piece.scale = (size,) * 3
    piece.rotation_euler = (0, 0, math.radians(turn))


def light():
    """The light of every picture, and for what the gold reflects a warm room, dark at its floor (`kit.studio`, without its lamps)."""
    kit.studio()
    for lamp in [made for made in bpy.data.objects if made.type == "LIGHT"]:
        bpy.data.objects.remove(lamp)
    room = bpy.context.scene.world.node_tree
    dark, mix, path = (room.nodes.new(f"ShaderNode{kind}") for kind in ("Background", "MixShader", "LightPath"))
    dark.inputs[0].default_value = (0, 0, 0, 1)
    room.links.new(path.outputs["Is Glossy Ray"], mix.inputs[0])
    room.links.new(dark.outputs[0], mix.inputs[1])
    room.links.new(room.nodes["Background"].outputs[0], mix.inputs[2])
    room.links.new(mix.outputs[0], room.nodes["World Output"].inputs[0])
    kit.light((0, 0, 1.2), 1.7)
    # One more lamp from the front, for whites that are white.
    kit._area("front", (-1, -14, 5), (-0.4, 0.9, 2), 6, 900, (1, 1, 1))


def scene():
    kit.start()
    (base,) = drawn(title.coin)
    base.rotation_mode = "XYZ"
    base.location, base.scale, base.rotation_euler = (0, 0, 0), (COIN,) * 3, (0, 0, math.radians(12))
    face, back = drawn(title.cards)
    # A wider fan than in the title: the spade of the ace shows whole.
    face.location.x, back.location.x = face.location.x - 0.16, back.location.x + 0.16
    fan = kit._group("fan", [face, back])
    fan.location, fan.scale = (-0.45, 0.95, 1.95), (2.35,) * 3
    put(kit.bag(), 1.5, 0.15, 8, 1.55)
    put(kit.die("red", 5), -1.0, -1.15, 28, 1.15)
    put(kit.die("white", 6), 0.28, -1.5, -24)
    put(kit.die("blue", 3), 1.42, -1.25, 16, 0.85)
    put(kit.pawn("white"), -2.05, -0.75, 0, 1.15)
    put(kit.pawn("green"), 2.3, -0.95, 0, 1.1)
    put(kit.tokens(["blue", "white", "red"]), -0.55, -2.15, 0, 0.9)
    light()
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
