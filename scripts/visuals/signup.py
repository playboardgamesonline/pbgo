"""The still over the title of the sign-up card: the two cards of the home's title, a bag, dice, pawns and its gold coin on a table that fades out, on a transparent ground.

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
WIDE, HIGH = 8.8, 4.9
# The table, a long oval: half its length and half its depth, and between which shares of them it fades out.
TABLE = (4.3, 2.9)
FADE = (0.45, 1.0)


def drawn(make):
    """What a piece of the title leaves in the scene on its first picture: the objects that hang from nothing, still."""
    before = set(bpy.data.objects)
    make()
    bpy.context.scene.frame_set(0)
    pieces = [made for made in bpy.data.objects if made not in before and made.parent is None]
    for piece in pieces:
        piece.animation_data_clear()
    return pieces


def table():
    """A table of dark grey felt with no edge: it fades out round the pieces, so that the picture sits on any ground."""
    felt = kit._principled("felt", "#55565c", 0.95)
    kit._grain(felt, 60, 0.25)
    tree = felt.node_tree
    where, size, fade, clear, mix = (tree.nodes.new(f"ShaderNode{kind}") for kind in ("TexCoord", "VectorMath", "MapRange", "BsdfTransparent", "MixShader"))
    size.operation = "LENGTH"
    fade.interpolation_type = "SMOOTHERSTEP"
    fade.inputs["From Min"].default_value, fade.inputs["From Max"].default_value = FADE
    fade.inputs["To Min"].default_value, fade.inputs["To Max"].default_value = 0, 1
    tree.links.new(where.outputs["Object"], size.inputs[0])
    tree.links.new(size.outputs["Value"], fade.inputs["Value"])
    tree.links.new(fade.outputs[0], mix.inputs[0])
    tree.links.new(tree.nodes["Principled BSDF"].outputs[0], mix.inputs[1])
    tree.links.new(clear.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], tree.nodes["Material Output"].inputs[0])
    top = kit._flat("table", [kit._disc(0, 0, 1)], felt, 0.02)
    top.scale = (*TABLE, 1)
    top.location.z = -0.02


def put(piece, x, y, turn=0, size=1.0):
    """A piece on the table, turned (degrees) about its foot."""
    piece.location = (x, y, 0)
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
    table()
    face, back = drawn(title.cards)
    # A wider fan than in the title: the spade of the ace shows whole.
    face.location.x, back.location.x = face.location.x - 0.16, back.location.x + 0.16
    fan = kit._group("fan", [face, back])
    fan.location, fan.scale = (-0.35, 0.95, 1.62), (1.95,) * 3
    put(kit.bag(), 2.0, 0.35, 8, 1.4)
    put(kit.die("red", 5), -1.75, -0.75, 28, 1.05)
    put(kit.die("white", 6), 0.05, -1.25, -24, 0.95)
    put(kit.die("blue", 3), -2.75, 0.35, 12, 0.8)
    put(kit.pawn("white"), -2.95, -0.8, 0, 1.0)
    put(kit.pawn("green"), 3.1, -0.35, 0, 1.0)
    put(kit.tokens(["blue", "white", "red"]), -0.85, -1.75, 0, 0.9)
    # The coin stands on its edge against the bag, its star to the front
    (coin,) = drawn(title.coin)
    coin.rotation_mode, coin.scale = "XYZ", (1.1,) * 3
    coin.rotation_euler = (math.radians(74), 0, math.radians(14))
    coin.location = (1.6, -1.25, 0.65)
    light()
    kit.camera(where=(-1.2, -24, 6.4), look=(0, 0, 1.2), lens=100)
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
