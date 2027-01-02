"""The throw of the 404: three white ten-sided dice fall on a table of dark felt, bounce, and stop on 4, 0 and 4, the nought turning on its tip between the two fours and stopping last.

python scripts/visuals/notfound.py <folder> [width] [samples] [first] [last]

Writes one PNG a picture (`0000.png`…), 60 a second, on black: the page takes the light of it, so that its own black shows round the table. `notfound.sh` draws them all and packs them for the site.
The dice are thrown for real: `cast.json` is what Blender's physics did of them (`cast.py`). The first pictures are for a visitor who asks for another throw: the dice leave the table as when a fist hits it, and are out of the picture when the
throw begins. So the film starts on the dice at rest, where it ends.
"""

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit

FPS = 60
# What the picture shows, in units (how high a die lies): from side to side, from its foot to its top, and how high over its foot the middle of the dice is. The page sizes it with the same three (`not-found-dice.tsx`).
WIDE, HIGH, FOOT = 10, 6, 2.6
# The number of a ten-sided die is on top of it, so the camera looks down on the table, which no other picture of the site does: how far over the table it is, in degrees.
OVER, AWAY = 66, 24
# The table, an oval that fades out from its middle: half its length and half its depth.
TABLE = (5, 3)
NUMBERS = {"left": 4, "middle": 0, "right": 4}

# How each die leaves the table: its speed (to the right, away from the reader, up) and its turn (the axis, as long as it turns in radians a second). Nothing but its weight acts on it then, the one of the throw.
LEAP = {"left": ((-1.6, 7.5, 18.5), (-7, 4, -5)), "middle": ((0.3, 8.5, 20), (-9, -3, 6)), "right": ((1.8, 7, 17.5), (-6, -5, 8))}
# The picture the throw begins on: 0.4 s, which the page knows too.
THROWN = 24


def leaps(rest, name, weight):
    """The pictures of a die that leaves its place, `rest`, for the air."""
    speed, turn = (Vector(v) for v in LEAP[name])
    place, spin = Vector(rest[:3]), Quaternion(rest[3:])
    for i in range(THROWN):
        t = i / FPS
        yield place + speed * t - Vector((0, 0, weight * t * t / 2)), Quaternion(turn.normalized(), turn.length * t) @ spin


def dice():
    """The three dice and their moves, a key a picture. Gives how many pictures there are."""
    cast = json.loads((Path(__file__).resolve().parent / "cast.json").read_text())
    last = THROWN + max(film["from"] + len(film["poses"]) for film in cast["dice"].values())
    for name, film in cast["dice"].items():
        die = kit._link(name, kit.d10_mesh("pure"))
        lying = kit.lying(NUMBERS[name])
        die.rotation_mode = "QUATERNION"
        poses = list(leaps(film["poses"][-1], name, cast["weight"]))
        # Out of the picture until it is thrown
        first = film["poses"][0]
        poses += [(Vector((*first[:2], first[2] + 40)), Quaternion(first[3:]))] * film["from"]
        poses += [(Vector(pose[:3]), Quaternion(pose[3:])) for pose in film["poses"]]
        poses += [poses[-1]] * (last - len(poses))
        before = None
        for i, (place, spin) in enumerate(poses):
            spin = spin @ lying
            # The same rotation has two signs: the near one, or the move goes the long way round between two pictures
            spin = -spin if before and before.dot(spin) < 0 else spin
            before = spin
            die.location, die.rotation_quaternion = place, spin
            die.keyframe_insert("location", frame=i)
            die.keyframe_insert("rotation_quaternion", frame=i)
        for curve in die.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
            for point in curve.keyframe_points:
                # It does not slide from over the picture to where its throw begins: its place jumps
                point.interpolation = "CONSTANT" if THROWN - 1 <= point.co[0] < THROWN + film["from"] else "LINEAR"
    return last


def light():
    """One large soft lamp over the table, a little to the left and toward the reader: the sides on top, which have the numbers to read, are the lightest."""
    kit.daylight()
    for lamp in ("key", "front"):
        bpy.data.objects.remove(bpy.data.objects[lamp])
    bpy.context.scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.12
    # Large and very far, so that a die high in the air is hardly lighter than one on the table
    kit._area("lamp", (-17, -16, 60), (0, 0, 0), 30, 65000, (1, 1, 1))
    kit.black_ground()


def frame():
    """The camera: far, with a long lens, and the middle of the dice `FOOT` over the foot of the picture."""
    over, look = math.radians(OVER), Vector((0, 0, 0.5))
    kit.camera(where=look + AWAY * Vector((0, -math.cos(over), math.sin(over))), look=look, lens=100)
    camera = bpy.context.scene.camera.data
    camera.dof.use_dof = False
    camera.sensor_width, camera.lens = 36, 36 * AWAY / WIDE
    camera.shift_y = (HIGH / 2 - FOOT) / WIDE
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1000, round(1000 * HIGH / WIDE)


if __name__ == "__main__":
    # `blender --background --python notfound.py -- <folder>…` gives the script's own arguments after the two dashes
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    folder = args[0]
    width, samples = (int(v) for v in (args[1:3] + ["480", "16"][len(args[1:3]) :]))
    kit.start()
    kit.felt_table(TABLE, (0, 1), "#3e3e3e")
    total = dice()
    first, last = (int(v) for v in (args[3:5] + ["0", str(total - 1)][len(args[3:5]) :]))
    light()
    frame()
    print("PICTURES", total)
    kit.frames(folder, first, last, width, samples, clear=False)
