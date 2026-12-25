"""The pieces of the home's title, each a short move on a transparent ground: a die, a coin, the suits and two cards.

python scripts/visuals/title.py <die|coin|suits|cards> <folder> [size] [samples] [first] [last]

Writes one PNG a frame (`0000.png`…). `title.sh` draws the four and packs them for the site.
The unit is half an em of the title, so a die of one unit is as high as an "o". The moves start and end on the same still pose.
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit

FPS = 30
# How many ems of the title the side of the picture is: the piece and the room its move takes. The utilities `title-piece` and `title-cards` of platform.css size it on the page (`--clip`).
EMS = {"die": 2.0, "coin": 1.4, "suits": 1.3, "cards": 1.3}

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


# The die sees the page as a table looked at from above: `right` and `up` on the page, and the reader over it.
RIGHT, UP, READER = X, Z, -Y


def _hatch():
    """The trapdoor under the die, level with the page: a dark well and the two leaves that close it. Gives the hinges, the one at the left first."""
    dark, leaf = kit._principled("well", "#0c0c0f", 0.7), kit._principled("leaf", "#1d1e23", 0.4, 0.0, 0.3)
    side, deep, corner = 1.03, 2.2, 0.17
    stand = turn(X, 90)
    ring = kit._flat("well", [kit._rounded(side + 0.03, side + 0.03, corner), kit._rounded(side, side, corner)], dark, deep / 2)
    floor = kit._flat("well floor", [kit._rounded(side, side, corner)], dark, 0.01)
    for part, depth in ((ring, deep / 2 + 0.03), (floor, deep)):
        part.rotation_mode, part.rotation_quaternion = "QUATERNION", stand
        part.location = (0, 0.5 + depth, 0)
    hinges = []
    outline = kit._rounded(side - 0.012, side - 0.012, corner)
    for hand in (-1, 1):
        half = [(x, y) for x, y in outline if x * hand > 0]
        middle = 0.004 * hand
        half = sorted(half, key=lambda point: math.atan2(point[1], point[0] * hand))
        half = [(middle, half[0][1])] + half + [(middle, half[-1][1])]
        made = kit._flat("leaf", [[(x - hand * side / 2, y) for x, y in half]], leaf, 0.006, 0.004)
        made.rotation_mode, made.rotation_quaternion = "QUATERNION", stand
        hinge = kit._group("hinge", [made])
        hinge.location = (hand * side / 2, 0.52, 0)
        hinges.append(hinge)
    return hinges


def die():
    """Flat on its six, it rolls round its place, a face at a time, over the letters next to it, comes home, falls through a trapdoor that opens under it, and is thrown back out of it on its six."""
    cube = bpy.data.objects.new("die", kit._die_mesh("pure"))
    bpy.context.scene.collection.objects.link(cube)
    holder = centred(cube, 0)
    # The six faces the camera (-y), its pips in two columns.
    cube.rotation_mode = "QUATERNION"
    cube.rotation_quaternion = turn(X, -90)
    left, right = _hatch()
    way = [RIGHT, UP, -RIGHT, -RIGHT, -UP, RIGHT]
    wait, roll, rest, fall, shut, rise = 2, 44, 3, 11, 5, 21
    down = wait + roll + rest
    out = down + fall + shut
    total = out + rise

    def rolled(p):
        """Where the die is after `p` faces: it turns on the edge that touches the page."""
        spin, place = Quaternion(), Vector()
        for step in way[: int(p)]:
            spin, place = turn(READER.cross(step), 90) @ spin, place + step
        if p < len(way) and p % 1:
            step = way[int(p)]
            tip = turn(READER.cross(step), 90 * (p % 1))
            edge = place + step * 0.5 - READER * 0.5
            place, spin = edge + tip @ (place - edge), tip @ spin
        return spin, place

    for i in range(total):
        if i < down:
            t = min(1, max(0, i - wait) / roll)
            # Off at once, then slower and slower, down to the last face it falls on
            spin, place = rolled(min(len(way), len(way) * (1 - (1 - t) ** 1.7) if t < 1 else len(way)))
            size = 1
        elif i < out:
            t = min(1, (i - down) / fall)
            spin, place = rolled(len(way))
            spin, place = turn(X, 16 * t * t) @ spin, Vector((0, 3.0 * t * t, 0)) if t < 0.86 else Vector((0, 60, 0))
            size = 1 if t < 0.86 else 0.001
        else:
            t = (i - out) / (rise - 1)
            # Thrown up at the reader, it falls back on the page and gives a little
            up = math.sin(math.pi * min(1, t / 0.72))
            if t < 0.72:
                deep = max(0, 1 - t / 0.16)
                place = Vector((0, 2.2 * deep - 1.5 * up, 0))
                spin = turn(X, -360 * (1 - t / 0.72) ** 1.5) @ turn(Y, 90 * (1 - t / 0.72))
            else:
                place = Vector((0, -0.10 * math.sin(math.pi * (t - 0.72) / 0.28), 0))
                spin = Quaternion()
            size = 1
        key(holder, i, spin, place, size)
        # The leaves drop under the die, close on the empty well, and are pushed open again
        if i < out:
            wide = ease((i - down + 3) / 5, 2) * (1 - ease((i - down - fall + 1) / shut, 2))
        else:
            wide = ease((i - out + 2) / 3, 2) * (1 - ease((i - out - 6) / 6, 2))
        key(left, i, turn(Z, 88 * wide), left.location)
        key(right, i, turn(Z, -88 * wide), right.location)
    return total


def _metal(name, colour, roughness, grain):
    """A struck metal: bare, with a fine grain in its colour (`grain`, the share of it that comes and goes), as sand gives a mint's dies."""
    made = kit._principled(name, colour, roughness, 1.0)
    tree = made.node_tree
    slot = tree.nodes["Principled BSDF"].inputs["Base Color"]
    noise, level, mixed = (tree.nodes.new(f"ShaderNode{kind}") for kind in ("TexNoise", "MapRange", "VectorMath"))
    where = tree.nodes.new("ShaderNodeTexCoord")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 85, 1
    for key_, value in {"From Min": 0.3, "From Max": 0.7, "To Min": 1 - grain, "To Max": 1 + grain}.items():
        level.inputs[key_].default_value = value
    mixed.operation = "SCALE"
    mixed.inputs[0].default_value = slot.default_value[:3]
    tree.links.new(where.outputs["Object"], noise.inputs["Vector"])
    tree.links.new(noise.outputs[0], level.inputs["Value"])
    tree.links.new(level.outputs[0], mixed.inputs["Scale"])
    tree.links.new(mixed.outputs[0], slot)
    return made


# The figure of the coin and the letter of the ace, on a square of one unit.
ONE = [(-0.24, 0.25), (0.03, 0.5), (0.17, 0.5), (0.17, -0.36), (0.31, -0.36), (0.31, -0.5), (-0.23, -0.5), (-0.23, -0.36), (-0.03, -0.36), (-0.03, 0.27), (-0.15, 0.16)]
A = [
    [(-0.36, -0.5), (-0.11, 0.5), (0.11, 0.5), (0.36, -0.5), (0.18, -0.5), (0.125, -0.25), (-0.125, -0.25), (-0.18, -0.5)],
    [(-0.087, -0.10), (0.087, -0.10), (0, 0.29)],
]

# The knight of the coin, on a sheet 100 wide and 110 high, y down: a smooth line through the points, those with a third value being corners.
CREST = [(27, 103, 1), (25, 90), (21, 75), (20, 58), (23, 41), (30, 27), (38, 19), (43, 14.5)]
HORSE = [(47, 8, 1), (52, 17), (60, 24), (69, 35), (79, 47), (84.5, 54), (84, 61), (78.5, 65.5), (73, 64), (70.5, 68.5), (64, 68.5), (57, 65.5), (52.5, 68)]
HORSE += [(54, 76), (61, 87), (65, 97), (66, 103, 1)] + CREST
MANE = [(47, 8, 1), (45, 20), (39, 30), (35.5, 42), (34, 55), (34.5, 68), (37, 82), (41, 94), (42, 103, 1)] + CREST
LOCKS = [[(27, 33), (34, 32), (41, 27)], [(22, 46), (29, 44), (36.5, 39)], [(19.5, 60), (27, 58.5), (34.5, 53)], [(20.5, 74), (28, 72.5), (35, 66)], [(24, 88), (31, 86), (37.5, 80)]]
JAW, MOUTH = [(54, 68), (50, 62), (50, 52), (55, 45)], [(73, 64), (76.5, 61.5), (79, 61)]
EYE, NOSTRIL = (58, 34.5, 62, 38), (79, 53.5, 81.2, 56.5)


def _curve(points, closed=True, steps=14):
    """A smooth line through the points, straight into its corners."""
    line, count = [], len(points)
    for i in range(count if closed else count - 1):
        before, a, b, after = (points[j % count] if closed else points[min(max(j, 0), count - 1)] for j in (i - 1, i, i + 1, i + 2))
        out = [0 if len(a) > 2 else (b[k] - before[k]) / 2 for k in (0, 1)]
        in_ = [0 if len(b) > 2 else (after[k] - a[k]) / 2 for k in (0, 1)]
        for step in range(steps):
            t = step / steps
            p, q, r, w = 2 * t**3 - 3 * t * t + 1, t**3 - 2 * t * t + t, 3 * t * t - 2 * t**3, t**3 - t * t
            line.append(tuple(p * a[k] + q * out[k] + r * b[k] + w * in_[k] for k in (0, 1)))
    return line if closed else line + [tuple(points[-1][:2])]


FINE = 6


def _sheet(draw):
    """A drawing on the sheet of a relief, white on black."""
    picture = Image.new("L", (100 * FINE, 110 * FINE), 0)
    draw(ImageDraw.Draw(picture), lambda points: [(x * FINE, y * FINE) for x, y in points])
    return picture


def _blurred(picture, radius):
    return np.asarray(picture.filter(ImageFilter.GaussianBlur(radius * FINE)), float) / 255


def _dome(points, radius):
    """Where a shape is, and its heights: round at its edge and flat in its middle."""
    picture = _sheet(lambda pen, on: pen.polygon(on(points), fill=255))
    inside = np.asarray(picture) > 0
    return inside, np.sqrt(sum(np.clip(_blurred(picture, radius / k) * 2 - 1, 0, 1) for k in (1, 2, 4)) / 3) * inside


def _cut(height, lines, width, depth, soft=0.5):
    """Lines cut in a relief."""
    groove = _sheet(lambda pen, on: [pen.line(on(_curve(line, closed=False)), fill=255, width=round(width * FINE)) for line in lines])
    return height - depth * _blurred(groove, soft) * (height > 0)


def _knight():
    """The heights of the heads, from 0 on the field to about 1: the knight of chess, modelled as a medal is."""
    _, height = _dome(_curve(HORSE), 9)
    mane_in, mane = _dome(_curve(MANE), 4)
    height = np.where(mane_in, 0.2 + 0.85 * mane, 0.85 * height)
    height = _cut(height, LOCKS, 1.2, 0.3)
    height = _cut(height, [JAW], 1.4, 0.35, 1.2)
    height = _cut(height, [MOUTH], 1, 0.3, 0.4)
    holes = _sheet(lambda pen, on: [pen.ellipse([v * FINE for v in hole], fill=255) for hole in (EYE, NOSTRIL)])
    return height - 0.4 * _blurred(holes, 0.4) * (height > 0)


def _relief(height, made_of, tall, deep, field):
    """Heights struck on a coin: the sheet is `tall` units high, the relief `deep` over the `field`, which is a height at a distance of the middle."""
    height = np.clip(height, 0, None)
    kernel = np.exp(-np.arange(-6, 7) ** 2 / 8)
    for axis in (0, 1):
        height = np.apply_along_axis(lambda row: np.convolve(row, kernel / kernel.sum(), "same"), axis, height)
    height, unit, step = height[::2, ::2], tall / 110, 2 / FINE
    rows, columns = np.nonzero(height > 0.002)
    middle = (columns.min() + columns.max()) / 2, (rows.min() + rows.max()) / 2
    vertices, faces, index = [], [], {}

    def corner(row, column):
        if (row, column) not in index:
            x, y = (column - middle[0]) * step * unit, (middle[1] - row) * step * unit
            index[row, column] = len(vertices)
            vertices.append((x, y, field(math.hypot(x, y)) + float(height[row, column]) * deep - 0.0005))
        return index[row, column]

    for row in range(height.shape[0] - 1):
        for column in range(height.shape[1] - 1):
            if height[row : row + 2, column : column + 2].max() > 0.002:
                faces.append((corner(row + 1, column), corner(row + 1, column + 1), corner(row, column + 1), corner(row, column)))
    mesh = bpy.data.meshes.new("relief")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(made_of)
    for face in mesh.polygons:
        face.use_smooth = True
    return kit._link("relief", mesh)


def coin():
    """A gold coin with a milled edge, a knight on its heads and a figure on its tails, tossed towards the camera for two turns."""
    gold, polished = _metal("coin gold", "#e3b02a", 0.32, 0.24), _metal("coin relief", "#fbd05c", 0.22, 0.08)
    rim, thick, reeds, dish = 0.60, 0.075, 96, 0.5

    def milled(radius, height, angle):
        if radius > rim - 0.004:
            radius -= 0.011 * (0.5 + 0.5 * math.cos(reeds * angle))
        return radius * math.cos(angle), radius * math.sin(angle), height

    def field(radius):
        """The field is a very shallow dish: the light goes from bright to dark across it."""
        return thick - 0.066 + 0.046 * (radius / dish) ** 2

    ground = [(max(0.0005, dish * k / 12), field(dish * k / 12)) for k in range(13)]
    edge = [(0.518, thick - 0.014), (0.532, thick - 0.004), (0.545, thick), (rim - 0.016, thick), (rim - 0.004, thick - 0.008)]
    half = ground + edge + [(rim, thick - 0.018)]
    body = kit._lathe("coin", [(r, -z) for r, z in half] + [(r, z) for r, z in reversed(half)], gold, reeds * 8, milled, True)
    # The rim and the edge are polished, as the relief is, and the field is not
    body.data.materials.append(polished)
    for face in body.data.polygons:
        if min(math.hypot(*body.data.vertices[v].co[:2]) for v in face.vertices) > dish - 0.001:
            face.material_index = 1
    parts = [body]
    figure = [(50 + x * 88, 55 - y * 88) for x, y in ONE]
    for height, tall, side in ((_knight(), 0.92, 0), (_dome(figure, 4)[1], 0.80, 180)):
        relief = _relief(height, polished, tall, 0.05, field)
        relief.matrix_basis = Matrix.Rotation(math.radians(side), 4, "X")
        parts.append(relief)
    holder = kit._group("coin", parts)
    # Its heads face the camera, turned enough to show the edge and up enough to take the light.
    stand = turn(X, 90)
    pose = turn(Z, 22) @ turn(X, -8)
    air, land = 44, 16
    for i in range(air + land):
        s = ease(i / air, 2.0)
        up = math.sin(math.pi * min(1, i / air))
        wobble = 13 * math.exp(-5 * (i - air) / FPS) * math.sin(24 * (i - air) / FPS) if air <= i < air + land - 1 else 0
        key(holder, i, pose @ turn(X, wobble - 720 * s) @ stand, (0, 0, 0.3 * up), 1 + 0.45 * up)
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
    """The wheel of the four suits goes round three times, as a slot machine does, from the heart to the heart, a little past it and back."""
    pieces = []
    for name, colour in (("heart", "red"), ("spade", "pure"), ("diamond", "red"), ("club", "pure")):
        size = {"heart": 0.63, "spade": 0.60, "diamond": 0.60, "club": 0.68}[name]
        parts = [_pillow(kit._suit(name, size), kit.material(colour))]
        pieces.append(kit._group(name, parts))
    radius, total = 1.55, 78
    for i in range(total):
        t = i / (total - 1)
        place = 12 * ease(t / 0.86, 2.4) + (0.09 * math.sin(math.pi * (t - 0.74) / 0.26) ** 2 if t > 0.74 else 0)
        for k, piece in enumerate(pieces):
            angle = (k - place) * 90
            away = (angle + 180) % 360 - 180
            spin = turn(X, away)
            # Behind the wheel a suit is out of the picture; in front it is shown whole.
            shown = max(0.001, min(1, (68 - abs(away)) / 28))
            middle = spin @ Vector((0, -radius, 0)) + Vector((0, radius, 0))
            key(piece, i, spin @ turn(Z, 12), middle, shown)
    return total


def _ace(suit):
    """The face of an ace: one large suit, and in two corners an A over a small one."""
    ink = kit._principled("print", "#0b0b0e" if suit in ("spade", "club") else kit.PALETTE["red"][0], 0.65)
    parts = []

    def mark(rings, x, y, half, lift=0.0):
        made = kit._flat("card print", rings, ink, 0.002)
        made.matrix_basis = Matrix.Rotation(half, 4, "Z") @ Matrix.Translation((x, y, lift))
        parts.append(made)

    for size, x, y, half in ((0.30, 0.02, 0, 0), (0.095, -0.345, 0.37, 0), (0.095, -0.345, 0.37, math.pi)):
        for i, shape in enumerate(kit._suit(suit, size)):
            mark(shape, x, y, half, i * 0.0004)
    for half in (0, math.pi):
        mark([[(x * 0.21, y * 0.21) for x, y in ring] for ring in A], -0.345, 0.59, half)
    return parts


def _back(colour):
    """The back of a card: a panel in a white border, and a field of small diamonds in a thin frame."""
    white = kit.material("pure")
    panel = kit._principled(f"card back {colour}", colour, 0.55)
    parts = [kit._flat("card panel", [kit._rounded(0.87, 1.32, 0.07)], panel, 0.002)]
    step, diamonds = 0.118, []
    for row in range(-10, 11):
        for column in range(-4, 5):
            x, y = (column + (row % 2) / 2) * step, row * step / 2 * 1.2
            if abs(x) < 0.34 and abs(y) < 0.56:
                diamonds.append([(x, y + 0.040), (x + 0.031, y), (x, y - 0.040), (x - 0.031, y)])
    for rings in ([kit._rounded(0.80, 1.25, 0.045), kit._rounded(0.775, 1.225, 0.035)], diamonds):
        line = kit._flat("card pattern", rings, white, 0.001)
        line.location.z = 0.002
        parts.append(line)
    return parts


def cards():
    """A small fan, one card showing its face and the other its back: it closes and opens again on a spring."""
    holders = []
    for side in ("face", "back"):
        parts = [kit._flat("card", [kit._rounded(1, 1.45, 0.11)], kit.material("pure"), 0.010, 0.006)]
        for part in _ace("spade") if side == "face" else _back("#143a9c"):
            part.location.z += 0.018
            parts.append(part)
        for part in parts:
            part.matrix_basis = Matrix.Rotation(math.radians(90), 4, "X") @ Matrix.Translation((0, 0.725, 0)) @ part.matrix_basis
        holders.append(kit._group("card", parts))
    close, open_ = 11, 31
    total = close + open_
    for i in range(total):
        spread = 1 - ease(i / close, 2.2) if i < close else spring((i - close - 1) / FPS, 12, 6)
        if i in (0, total - 1):
            spread = 1
        for card, lean, side, depth in ((holders[0], -15, -0.29, 0.03), (holders[1], 12, 0.23, -0.03)):
            tilt = turn(X, 4) @ turn(Z, -9) @ turn(Y, lean * spread)
            key(card, i, tilt, turn(X, 4) @ turn(Z, -9) @ Vector((side * spread, depth, 0)) + tilt @ Vector((0, 0, -0.725)))
    return total


def soften(folder, first, last):
    """Fades the top and the bottom of the pictures: a suit that leaves melts away instead of being cut by the edge."""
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
    if name == "coin":
        kit.studio()
    elif name in ("die", "cards"):
        kit.daylight()
    else:
        kit.light(target=(0, 0, 0), power=1.9)
        # A piece alone has nothing round it to reflect: two soft panels, over the camera and behind it, draw its shape.
        kit._area("panel", (-1.5, -8, 5), (0, 0, 0), 7, 420, (1, 0.98, 0.95))
        kit._area("front", (-3, -22, 1), (0, 0, 0), 12, 2200, (1, 0.97, 0.92))
    kit.cutout(EMS[name] * 2)
    print("FRAMES", total)
    kit.frames(folder, first, last, size, samples, shutter=1.0 if name == "suits" else 0.5)
    if name == "suits":
        soften(folder, first, last)
