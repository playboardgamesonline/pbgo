"""The still over "Join the game" in the sign-up card: the pieces of the home's title together, on a transparent ground.

python scripts/visuals/join.py <file.png> [width] [samples]
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit
import title

# How far the picture goes from its middle, in units: to each side, up and down.
WIDE, HIGH = 2.05, 1.12


def posed(pieces, where, spin=(0, 0, 0), size=1.0, apart=1.0):
    """Pieces of the title in their still pose, held together, then turned (degrees), sized and placed. `apart` moves them away from each other."""
    holder = kit._group("held", [])
    for piece in pieces:
        piece.animation_data_clear()
        piece.location.x *= apart
        piece.parent = holder
    holder.location, holder.scale = where, (size,) * 3
    holder.rotation_euler = [math.radians(angle) for angle in spin]


def drawn(make):
    """What a piece of the title leaves in the scene on its first picture: the objects that hang from nothing."""
    before = set(bpy.data.objects)
    make()
    bpy.context.scene.frame_set(0)
    return [made for made in bpy.data.objects if made not in before and made.parent is None]


def light():
    """Daylight for the white pieces, and for what the gold reflects a warm room, dark at its floor."""
    kit.studio()
    room = bpy.context.scene.world.node_tree
    seen = room.nodes["Background"]
    plain, mix, path = (room.nodes.new(f"ShaderNode{kind}") for kind in ("Background", "MixShader", "LightPath"))
    plain.inputs[0].default_value, plain.inputs[1].default_value = (1, 1, 1, 1), 0.5
    room.links.new(path.outputs["Is Glossy Ray"], mix.inputs[0])
    room.links.new(plain.outputs[0], mix.inputs[1])
    room.links.new(seen.outputs[0], mix.inputs[2])
    room.links.new(mix.outputs[0], room.nodes["World Output"].inputs[0])
    kit._area("front", (-2, -20, 2), (0, 0, 0), 10, 1100, (1, 1, 1))
    view = bpy.context.scene.view_settings
    view.look, view.view_transform = "None", "Khronos PBR Neutral"


def scene():
    kit.start()
    posed(drawn(title.cards), (0.02, 0.75, 0.22), (0, 3, 0), 1.08, 1.25)
    die = kit._link("die", kit._die_mesh("pure"))
    die.matrix_basis = Matrix.Rotation(math.radians(-90), 4, "X")
    posed([die], (-0.95, -0.35, -0.42), (24, -12, 32), 0.92)
    posed(drawn(title.coin), (0.98, -0.30, -0.40), (0, 10, -4), 0.98)
    suits = drawn(title.suits)
    heart = next(piece for piece in suits if piece.name.startswith("heart"))
    for piece in [made for made in bpy.data.objects if made.parent in suits and made.parent is not heart]:
        bpy.data.objects.remove(piece)
    posed([heart], (0.06, -0.95, -0.62), (0, 9, 4), 0.66)
    light()
    kit.cutout(WIDE, WIDE, HIGH, HIGH)


if __name__ == "__main__":
    out = Path(sys.argv[1]).resolve()
    width, samples = (int(value) for value in (sys.argv[2:4] + ["960", "64"][len(sys.argv) - 2 :]))
    scene()
    bpy.context.scene.render.film_transparent = True
    bpy.context.scene.render.image_settings.color_mode = "RGBA"
    kit.render(out, width, round(width * HIGH / WIDE), samples)
