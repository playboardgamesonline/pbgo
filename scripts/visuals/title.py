"""The pieces of the home's title, each a short move on a transparent ground: a die, a coin, the suits and two cards.

python scripts/visuals/title.py <die|coin|suits|cards> <folder> [size] [samples] [first] [last]

Writes one PNG a frame (`0000.png`…). `title.sh` draws the four and packs them for the site.
The unit is half an em of the title, so a die of one unit is as high as an "o". The moves start and end on the same still pose.
"""

import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit

FPS = 30
# How many ems of the title the side of the picture is: the piece and the room its move takes. The utilities `title-piece` and `title-cards` of platform.css size it on the page (`--clip`).
EMS = {"die": 1.0, "coin": 1.0, "suits": 1.3, "cards": 1.3}

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def turn(axis, degrees):
    return Quaternion(axis, math.radians(degrees))


def mix(a, b, t):
    return a + (b - a) * t


def ease(t, power=3):
    """In and out."""
    t = min(1, max(0, t))
    return 0.5 * (2 * t) ** power if t < 0.5 else 1 - 0.5 * (2 - 2 * t) ** power


def spring(t, bounce=9, damp=6):
    """From 0 to 1, a little past it and back, `t` in seconds."""
    return 0 if t <= 0 else 1 - math.exp(-damp * t) * math.cos(bounce * t)


def key(piece, frame, spin, where=(0, 0, 0), size=1.0):
    piece.rotation_mode = "QUATERNION"
    before = piece.rotation_quaternion.copy()
    # The same rotation has two signs: the near one, or the move goes the long way round between two frames.
    piece.rotation_quaternion = -spin if frame and before.dot(spin) < 0 else spin
    piece.location, piece.scale = where, (size,) * 3
    for channel in ("rotation_quaternion", "location", "scale"):
        piece.keyframe_insert(channel, frame=frame)


def centred(piece, height):
    """A holder whose origin is the middle of the piece, `height` above its foot."""
    holder = bpy.data.objects.new("holder", None)
    bpy.context.scene.collection.objects.link(holder)
    piece.parent = holder
    piece.location.z -= height
    return holder


def die():
    """Rolls from the six to the three, rests a frame, and rolls back to the six: two moves of the same length."""
    cube = bpy.data.objects.new("die", kit._die_mesh("white"))
    bpy.context.scene.collection.objects.link(cube)
    holder = centred(cube, 0)
    # The six in front (-y) and the two on top: a quarter turn round the vertical brings the three.
    cube.rotation_mode = "QUATERNION"
    cube.rotation_quaternion = turn(Y, 90) @ turn(X, -90)
    pose = turn(X, 15) @ turn(Z, 24)
    roll = 48
    for move, start in enumerate((0, 90)):
        for i in range(roll):
            t = i / (roll - 1)
            s = ease(t, 3.4)
            spin = turn(Z, start + s * (720 + (90 if move == 0 else 270)))
            hop = math.sin(math.pi * s)
            key(holder, move * roll + i, pose @ turn(X, 360 * s) @ spin, (0, 0, 0.12 * hop), 1 + 0.14 * hop)
    return 2 * roll


def _strokes(path):
    """The points of the lines of a drawing of `coin.json` (M, L, C, Q, Z, all absolute)."""
    points, here, first = [], None, None
    for command, rest in re.findall(r"([MLCQZ])([^MLCQZ]*)", path):
        n = [float(v) for v in re.findall(r"-?\d+\.?\d*", rest)]
        pairs = [Vector(p) for p in zip(n[::2], n[1::2])]
        if command == "M":
            here = first = pairs[0]
            points = [here]
            pairs = pairs[1:]
            command = "L"
        if command == "L":
            for p in pairs:
                points.append(p)
                here = p
        elif command == "Z":
            points.append(first)
        else:
            step = 3 if command == "C" else 2
            for k in range(0, len(pairs), step):
                a, b, c = here, pairs[k], pairs[k + 1]
                for i in range(1, 11):
                    t = i / 10
                    if step == 2:
                        points.append((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c)
                    else:
                        d = pairs[k + 2]
                        points.append((1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t**3 * d)
                here = points[-1]
    return points


def _emblem(side, made_of):
    drawing = json.loads((Path(__file__).parent / "coin.json").read_text())[side]
    parts = []

    def line(path, weight, fill=False):
        ring = [((p.x - 50) / 100 * 0.84, -(p.y - 50) / 100 * 0.84) for p in _strokes(path)]
        if fill:
            parts.append(kit._flat("leaf", [ring[:-1]], made_of, 0.012, 0.006))
            return
        curve = bpy.data.curves.new("line", "CURVE")
        curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", weight, 3, True
        spline = curve.splines.new("POLY")
        spline.points.add(len(ring) - 1)
        for point, (x, y) in zip(spline.points, ring):
            point.co = (x, y, 0, 1)
        curve.materials.append(made_of)
        parts.append(kit._link("line", curve))

    line(drawing["outline"], 0.017)
    for group, weight in (("detail", 0.012), ("fine", 0.009)):
        for path in drawing[group]:
            line(path, weight)
    for path in drawing["leaves"]:
        line(path, 0, True)
    return parts


def coin():
    """Tossed for two turns, from the top to the bottom, and it lands with a small bounce."""
    gold = kit.material("gold")
    dark = kit._principled("gold engraving", "#a8741f", 0.4, 0.85)
    rim, thick = 0.60, 0.055
    profile = [(0.01, -thick + 0.03), (rim - 0.1, -thick + 0.03), (rim - 0.085, -thick), (rim - 0.02, -thick), (rim, -thick + 0.02)]
    body = kit._lathe("coin", profile + [(r, -z) for r, z in reversed(profile)], gold, 160)
    parts = [body]
    for name, side in (("heads", 0), ("tails", 180)):
        for part in _emblem(name, dark):
            part.matrix_basis = Matrix.Rotation(math.radians(side), 4, "X") @ Matrix.Translation((0, 0, thick - 0.028))
            parts.append(part)
    holder = kit._group("coin", parts)
    # Its heads face the camera.
    stand = turn(X, 90)
    pose = turn(Z, 16) @ turn(X, 4)
    air, land = 48, 16
    for i in range(air + land):
        s = ease(i / (air - 1), 2.6)
        up = math.sin(math.pi * s)
        settle = 1 - 0.07 * math.exp(-7 * (i - air) / FPS) * math.sin(22 * (i - air) / FPS) if i >= air else 1
        if i == air + land - 1:
            settle = 1
        key(holder, i, pose @ turn(X, 720 * s) @ stand, (0, 0, 0.1 * up), settle * (1 + 0.3 * up))
    return air + land


def _pillow(shapes, made_of):
    """Shapes joined in one solid with every edge and tip round, standing in front of the camera."""
    bpy.ops.object.select_all(action="DESELECT")
    for shape in shapes:
        part = kit._flat("suit", shape, made_of, 0.13)
        part.select_set(True)
        bpy.context.view_layer.objects.active = part
    bpy.ops.object.convert(target="MESH")
    if len(shapes) > 1:
        bpy.ops.object.join()
    solid = bpy.context.object
    solid.matrix_basis = Matrix.Rotation(math.radians(90), 4, "X")
    one = solid.modifiers.new("one", "REMESH")
    one.mode, one.voxel_size, one.use_smooth_shade = "VOXEL", 0.012, True
    soft = solid.modifiers.new("soft", "SMOOTH")
    soft.factor, soft.iterations = 0.5, 45
    return solid


def suits():
    """The wheel of the four suits goes round once, from the heart to the heart, a little past it and back."""
    pieces = []
    for name, colour in (("heart", "red"), ("spade", "white"), ("diamond", "red"), ("club", "white")):
        size = {"heart": 0.63, "spade": 0.60, "diamond": 0.60, "club": 0.68}[name]
        parts = [_pillow(kit._suit(name, size), kit.material(colour))]
        pieces.append(kit._group(name, parts))
    radius, total = 1.55, 66
    for i in range(total):
        t = i / (total - 1)
        place = 4 * ease(t / 0.86, 2.4) + (0.09 * math.sin(math.pi * (t - 0.74) / 0.26) ** 2 if t > 0.74 else 0)
        for k, piece in enumerate(pieces):
            angle = (k - place) * 90
            away = (angle + 180) % 360 - 180
            spin = turn(X, away)
            # Behind the wheel a suit is out of the picture; in front it is shown whole.
            shown = max(0.001, min(1, (68 - abs(away)) / 28))
            middle = spin @ Vector((0, -radius, 0)) + Vector((0, radius, 0))
            key(piece, i, spin @ turn(Z, 12), middle, shown)
    return total


def cards():
    """The fan folds up, the pair turns round once, which shows their faces, and the fan opens again on a spring."""
    holders = []
    back_blue = kit._principled("card back", "#1a45ad", 0.55)
    for suit, colour in (("spade", "black"), ("heart", "red")):
        # `card` faces the camera with its suit; its back is a lattice on blue
        front = kit.card(suit, 1.0, lean=0)
        prints = [part for part in front.children if part.name.startswith(("card frame", "card suit"))]
        body = next(part for part in front.children if part not in prints)
        body.data.materials[0] = back_blue
        edge = kit._flat("card face", [kit._rounded(0.94, 1.39, 0.09)], kit.material("white"), 0.002)
        edge.matrix_basis = Matrix.Translation((0, -0.0185, 0.725)) @ Matrix.Rotation(math.radians(90), 4, "X")
        edge.parent = front
        for part in prints:
            part.data.materials[0] = kit.material("ink" if suit == "spade" else "red")
            part.location.y -= 0.006
        back = [kit._flat("card frame", [kit._rounded(0.86, 1.31, 0.065), kit._rounded(0.82, 1.27, 0.05)], kit.material("white"), 0.002)]
        for slope in (1, -1):
            for n in range(-9, 10):
                # A line of the lattice, cut to the frame
                ends = []
                for y in (-0.6, 0.6):
                    ends.append((n * 0.125 + slope * y, y))
                line = _clip(ends[0], ends[1], 0.385, 0.61)
                if line:
                    back.append(kit._tube("lattice", [(*line[0], 0), (*line[1], 0)], 0.0055, kit.material("white")))
        for part in back:
            part.matrix_basis = Matrix.Translation((0, 0.0185, 0.725)) @ Matrix.Rotation(math.radians(180), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X")
            part.parent = front
        holders.append(front)
    # At rest the backs are seen: the pair is turned half round
    fold, round_, open_ = 9, 26, 25
    total = fold + round_ + open_
    for i in range(total):
        if i < fold:
            spread = 1 - ease(i / fold, 2.4)
        elif i < fold + round_ - 4:
            spread = 0
        else:
            spread = spring((i - fold - round_ + 5) / FPS, 13, 7)
        if i == total - 1:
            spread = 1
        whole = turn(Z, 180 + 360 * ease((i - fold + 3) / (round_ + 2), 2.5))
        for card, lean, side, depth in ((holders[0], -13, -0.2, 0.05), (holders[1], 11, 0.2, -0.05)):
            # Seen from behind, the left and the lean are the other way round, hence the turn of the pair around both
            tilt = turn(Y, lean * spread)
            offset = Vector((side * spread, depth, -0.725))
            faced = turn(Z, math.degrees(whole.angle) if whole.axis.z > 0 else -math.degrees(whole.angle))
            key(card, i, turn(X, 5) @ turn(Z, -10) @ tilt @ faced, turn(X, 5) @ turn(Z, -10) @ (tilt @ Vector((0, 0, 0)) + offset))
    return total


def _clip(a, b, width, height):
    """The part of a line inside a box, or none."""
    t0, t1, (dx, dy) = 0.0, 1.0, (b[0] - a[0], b[1] - a[1])
    for p, q in ((-dx, a[0] + width), (dx, width - a[0]), (-dy, a[1] + height), (dy, height - a[1])):
        if p == 0:
            if q < 0:
                return None
        elif p < 0:
            t0 = max(t0, q / p)
        else:
            t1 = min(t1, q / p)
    return None if t1 - t0 < 0.02 else ((a[0] + t0 * dx, a[1] + t0 * dy), (a[0] + t1 * dx, a[1] + t1 * dy))


def soften(folder, first, last):
    """Fades the top and the bottom of the pictures: a suit that leaves melts away instead of being cut by the edge."""
    from PIL import Image, ImageChops

    for frame in range(first, last + 1):
        path = Path(folder) / f"{frame:04d}.png"
        picture = Image.open(path).convert("RGBA")
        width, height = picture.size
        edge = height * 0.16
        fade = Image.new("L", (1, height))
        fade.putdata([round(255 * min(1, y / edge, (height - 1 - y) / edge)) for y in range(height)])
        picture.putalpha(ImageChops.multiply(picture.getchannel("A"), fade.resize((width, height))))
        picture.save(path)


if __name__ == "__main__":
    name, folder = sys.argv[1], Path(sys.argv[2])
    size, samples = (int(v) for v in (sys.argv[3:5] + ["400", "48"][len(sys.argv[3:5]) :]))
    kit.start()
    total = {"die": die, "coin": coin, "suits": suits, "cards": cards}[name]()
    first, last = (int(v) for v in (sys.argv[5:7] + ["0", str(total - 1)][len(sys.argv[5:7]) :]))
    kit.light(target=(0, 0, 0), power=1.9)
    # A piece alone has nothing round it to reflect: two soft panels, over the camera and behind it, draw its shape.
    kit._area("panel", (-1.5, -8, 5), (0, 0, 0), 7, 420, (1, 0.98, 0.95))
    kit._area("front", (-3, -22, 1), (0, 0, 0), 12, {"coin": 8000, "cards": 700}.get(name, 2200), (1, 0.97, 0.92))
    kit.cutout(EMS[name] * 2)
    print("FRAMES", total)
    kit.frames(folder, first, last, size, samples)
    if name == "suits":
        soften(folder, first, last)
