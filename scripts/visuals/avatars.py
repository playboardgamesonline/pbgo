"""The avatars a member picks from: one piece of a game table each, standing in front of a plain colour of ours.

python scripts/visuals/avatars.py <folder> [size] [samples] [name…]

Writes `<name>.png`, a square to be cut in a circle: the piece keeps clear of the corners, and it has one simple shape, since it is most often seen 32 pixels wide.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit
import title

# The camera sees this much of the scene, in units.
SEEN = 2.0


def _room(colour):
    """A sheet of paper of one colour that curves up behind the piece, so that no line cuts the picture."""
    curve = [(-14, 0)] + [(1.6 + 2.2 * math.sin(a), 2.2 - 2.2 * math.cos(a)) for a in (math.pi / 2 * i / 24 for i in range(25))] + [(3.8, 16)]
    vertices = [(x, y, z) for y, z in curve for x in (-20, 20)]
    faces = [(i, i + 1, i + 3, i + 2) for i in range(0, len(vertices) - 2, 2)]
    mesh = bpy.data.meshes.new("room")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(kit._principled(f"paper {colour}", colour, 0.7))
    for face in mesh.polygons:
        face.use_smooth = True
    room = kit._link("room", mesh)
    # The paper takes the shadow of the piece and gives it nothing: a white die stays white in front of a red
    room.visible_diffuse = room.visible_glossy = False
    return room


def _light(air=(1, 1, 1), strength=0.42):
    """Bright and soft from the left, with a lamp behind at the right that draws the edge of the piece. `air` is the colour that comes from everywhere: warm for gold, which shows only what is round it."""
    room = bpy.data.worlds.new("avatar")
    room.use_nodes = True
    slots = room.node_tree.nodes["Background"].inputs
    slots["Color"].default_value, slots["Strength"].default_value = (*air, 1), strength
    bpy.context.scene.world = room
    kit._area("key", (-5, -6, 8), (0, 0, 0.6), 3, 620, (1, 0.97, 0.92))
    kit._area("front", (3, -16, 3), (0, 0, 0.6), 8, 420, (1, 1, 1))
    # What a varnish and a metal show: a long window at the left
    kit._area("window", (-7, -9, 1.5), (0, 0, 0.6), 3.5, 330, (1, 0.97, 0.9))
    kit._area("rim", (4.5, 1.2, 4), (0, 0, 0.7), 2, 170, (1, 0.98, 0.95))
    view = bpy.context.scene.view_settings
    view.look, view.view_transform = "None", "Khronos PBR Neutral"


def _still(move):
    """A piece of the home's title in its pose at rest: the clips start on it."""
    before = set(bpy.data.objects)
    move()
    bpy.context.scene.frame_set(0)
    made = set(bpy.data.objects) - before
    return kit._group("still", [piece for piece in made if piece.parent is None])


def die():
    return kit.place(kit.die("pure", 5), 0, 0, turn=-32), 1.04


def pawn():
    return kit.place(kit.pawn("blue"), 0, 0), 1.5


def suit(name, colour, size):
    def make():
        parts = [title._pillow(kit._suit(name, size), kit.material(colour))]
        return kit.place(kit._group(name, parts), 0, 0, turn=16, tilt=(-9, 0)), 1.26

    return make


def coin():
    return kit.place(_still(title.coin), 0, 0), 1.32


def cards():
    return kit.place(_still(title.cards), 0, 0), 1.24


AVATARS = {
    "die": (die, "#d8261f"),
    "coin": (coin, "#1b2f7a"),
    "heart": (suit("heart", "red", 0.63), "#f6e7cb"),
    "pawn": (pawn, "#f0b429"),
    "cards": (cards, "#0f7a4a"),
    "spade": (suit("spade", "black", 0.60), "#c9d0d8"),
}


def _fit(piece, tall):
    """Makes the piece `tall` units high and gives the middle of it."""
    def box():
        bpy.context.view_layer.update()
        graph = bpy.context.evaluated_depsgraph_get()
        points = []
        for part in piece.children_recursive:
            if part.type in ("MESH", "CURVE"):
                shape = part.evaluated_get(graph)
                points += [part.matrix_world @ v.co for v in shape.to_mesh().vertices]
                shape.to_mesh_clear()
        return [(min(p[i] for p in points), max(p[i] for p in points)) for i in range(3)]

    low, high = box()[2]
    piece.matrix_basis = Matrix.Scale(tall / (high - low), 4) @ piece.matrix_basis
    (left, right), (near, far), (low, high) = box()
    piece.matrix_basis = Matrix.Translation((-(left + right) / 2, -(near + far) / 2, -low)) @ piece.matrix_basis


def draw(name, out, size, samples):
    kit.start()
    make, colour = AVATARS[name]
    piece, tall = make()
    _fit(piece, tall)
    _room(colour)
    _light(*[(1, 0.88, 0.68), 0.95] if name == "coin" else [])
    # A little above the piece, so that it stands on something
    middle, away = tall / 2, 18
    kit.camera(where=(0, -away, middle + 3.6), look=(0, 0, middle), lens=100)
    view = bpy.context.scene.camera.data
    view.dof.use_dof = False
    view.sensor_width = SEEN * 100 / math.hypot(away, 3.6)
    kit.render(out, size, size, samples)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    size, samples = (int(v) for v in (sys.argv[2:4] + ["1024", "96"][len(sys.argv[2:4]) :]))
    for name in sys.argv[4:] or AVATARS:
        draw(name, folder / f"{name}.png", size, samples)
