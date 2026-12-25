"""The pieces of the home's title, each a short move on a transparent ground: a die, a coin, the suits and two cards.

python scripts/visuals/title.py <die|coin|suits|cards> <folder> [size] [samples] [first] [last]

Writes one PNG a frame (`0000.png`…). `title.sh` draws the four and packs them for the site.
The unit is half an em of the title, so a die of one unit is as high as an "o". The moves start and end on the same still pose.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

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


def die():
    """Flat on its six, it leaps at the camera, spinning, over the letters next to it, falls back, turns once more and stops on the six."""
    cube = bpy.data.objects.new("die", kit._die_mesh("white"))
    bpy.context.scene.collection.objects.link(cube)
    holder = centred(cube, 0)
    # The six faces the camera (-y), its pips in two columns.
    cube.rotation_mode = "QUATERNION"
    cube.rotation_quaternion = turn(X, -90)
    air, land = 46, 18
    for i in range(air + land):
        s = ease(i / air, 2.0)
        up = math.sin(math.pi * min(1, i / air)) ** 1.25
        # It tips over backwards twice and whirls round itself three times, the last quarter of a turn on the ground
        whirl = 1080 * s - 80 * (1 - spring((i - air * 0.9) / FPS, 11, 7)) * s
        if i in (0, air + land - 1):
            whirl = 0
        spin = turn(X, -720 * s) @ turn(Z, whirl)
        key(holder, i, spin, (0, 0, 0.42 * up), 1 + 0.95 * up)
    return air + land


def _metal(name, colour, roughness):
    """A struck metal: bare, with the fine grain of a coin that has been in a pocket."""
    made = kit._principled(name, colour, roughness, 1.0)
    kit._grain(made, scale=55, strength=0.03)
    return made


# The figure of the coin and of the ace, on a square of one unit.
ONE = [(-0.24, 0.25), (0.03, 0.5), (0.17, 0.5), (0.17, -0.36), (0.31, -0.36), (0.31, -0.5), (-0.23, -0.5), (-0.23, -0.36), (-0.03, -0.36), (-0.03, 0.27), (-0.15, 0.16)]

# The profile of the coin, on a sheet 100 wide and 110 high, y down: a smooth line through the points, those with a third value being corners.
FACE = [(62, 24), (66.5, 31), (68, 37), (67, 41), (70, 47), (74.6, 53.6), (74.2, 55.6), (70.8, 57.2, 1), (72.2, 60.6), (70.4, 63.2, 1), (71.6, 65.8), (68.8, 69), (70.2, 73.5), (68, 78.5), (62, 80.5)]
FACE += [(54, 77.5), (49.5, 81), (48, 88), (50.5, 95), (58, 101.5, 1), (44, 106), (29, 101.5, 1), (33.5, 92), (35, 82), (34, 70), (34, 45), (45, 28)]
HAIR = [(64.5, 27, 1), (60, 31), (54, 38), (51.5, 47), (48, 56), (41.5, 63), (35.5, 70), (31, 72.5), (27, 68), (24.5, 58), (22.5, 48), (23, 36), (28, 25), (37, 17), (48, 13.5), (58, 16), (64, 21.5)]
BUN = [(27, 46), (20, 43.5), (12.5, 46.5), (8.5, 54), (9.5, 63), (15.5, 69), (23.5, 69.5), (29, 64), (30, 54)]
# The strands, cut in the hair
STRANDS = [
    [(62, 24), (50, 27), (40, 35), (33, 48), (30, 62)],
    [(57, 19), (44, 21), (34, 30), (28, 43), (27, 56)],
    [(58, 31), (49, 37), (43, 47), (37, 58), (33, 66)],
    [(24, 50), (17, 50), (13, 56), (15, 63), (21, 64)],
    [(25, 57), (20, 55), (18, 59)],
]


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


def _profile():
    """The heights of the profile, from 0 on the field to about 1: a woman with her hair in a bun, modelled as a medal is."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter

    fine, size = 6, (100 * 6, 110 * 6)

    def sheet(draw):
        picture = Image.new("L", size, 0)
        draw(ImageDraw.Draw(picture))
        return picture

    def blurred(picture, radius):
        return np.asarray(picture.filter(ImageFilter.GaussianBlur(radius * fine)), float) / 255

    def shape(points):
        return sheet(lambda pen: pen.polygon([(x * fine, y * fine) for x, y in _curve(points)], fill=255))

    def dome(picture, radius):
        """Round at its edge and flatter in its middle."""
        inside = np.asarray(picture) > 0
        return inside, np.sqrt(sum(np.clip(blurred(picture, radius / k) * 2 - 1, 0, 1) for k in (1, 2, 4)) / 3) * inside

    _, face = dome(shape(FACE), 6)
    hair_in, hair = dome(shape(HAIR), 5)
    bun_in, bun = dome(shape(BUN), 3)
    height = np.where(bun_in, 0.2 + 0.85 * bun, 0.75 * face)
    height = np.where(hair_in, 0.25 + 0.8 * hair, height)

    def strands(pen):
        for strand in STRANDS:
            pen.line([(x * fine, y * fine) for x, y in _curve(strand, closed=False)], fill=255, width=round(1.1 * fine))

    height = np.clip(height - 0.22 * blurred(sheet(strands), 0.5) * (height > 0), 0, None)
    kernel = np.exp(-np.arange(-6, 7) ** 2 / 8)
    for axis in (0, 1):
        height = np.apply_along_axis(lambda row: np.convolve(row, kernel / kernel.sum(), "same"), axis, height)
    return height[::2, ::2], 2 / fine


def _medal(made_of, tall, deep):
    """The profile as a relief `tall` units high that stands `deep` over z = 0."""
    height, step = _profile()
    unit, vertices, faces, index = tall / 93, [], [], {}
    rows, columns = height.shape

    def corner(row, column):
        if (row, column) not in index:
            index[row, column] = len(vertices)
            vertices.append(((column * step - 43) * unit, (60 - row * step) * unit, float(height[row, column]) * deep - 0.0005))
        return index[row, column]

    for row in range(rows - 1):
        for column in range(columns - 1):
            if height[row : row + 2, column : column + 2].max() > 0.002:
                faces.append((corner(row + 1, column), corner(row + 1, column + 1), corner(row, column + 1), corner(row, column)))
    mesh = bpy.data.meshes.new("profile")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(made_of)
    for face in mesh.polygons:
        face.use_smooth = True
    return kit._link("profile", mesh)


def _struck(rings, made_of):
    """A flat shape struck in metal and not cut: every edge of its relief is a soft slope."""
    shape = kit._flat("coin relief", rings, made_of, 0.024)
    bpy.ops.object.select_all(action="DESELECT")
    shape.select_set(True)
    bpy.context.view_layer.objects.active = shape
    bpy.ops.object.convert(target="MESH")
    shape = bpy.context.object
    one = shape.modifiers.new("one", "REMESH")
    one.mode, one.voxel_size, one.use_smooth_shade = "VOXEL", 0.005, True
    soft = shape.modifiers.new("soft", "SMOOTH")
    soft.factor, soft.iterations = 0.5, 6
    return shape


def coin():
    """A gold coin with a milled edge, a profile on its heads and a figure on its tails, tossed towards the camera for two turns."""
    gold, polished = _metal("coin gold", "#ecc05a", 0.30), _metal("coin relief", "#fbd98a", 0.22)
    rim, thick, reeds = 0.60, 0.075, 96

    def milled(radius, height, angle):
        if radius > rim - 0.004:
            radius -= 0.011 * (0.5 + 0.5 * math.cos(reeds * angle))
        return radius * math.cos(angle), radius * math.sin(angle), height

    field = thick - 0.03
    half = [(0.0005, field), (0.30, field), (0.49, field), (0.515, field + 0.004), (0.53, thick - 0.004), (0.542, thick)]
    half += [(rim - 0.016, thick), (rim - 0.004, thick - 0.008), (rim, thick - 0.018)]
    parts = [kit._lathe("coin", [(r, -z) for r, z in half] + [(r, z) for r, z in reversed(half)], gold, reeds * 8, milled, True)]
    figure = _struck([[(x * 0.66, y * 0.66) for x, y in ONE]], polished)
    for relief, side in ((_medal(polished, 0.86, 0.05), 0), (figure, 180)):
        relief.matrix_basis = Matrix.Rotation(math.radians(side), 4, "X") @ Matrix.Translation((0, 0, field))
        parts.append(relief)
    holder = kit._group("coin", parts)
    # Its heads face the camera, turned enough to show the edge.
    stand = turn(X, 90)
    pose = turn(Z, 24) @ turn(X, 7)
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
    for name, colour in (("heart", "red"), ("spade", "white"), ("diamond", "red"), ("club", "white")):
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
    """The face of an ace: one large suit, and in two corners a 1 over a small one."""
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
        mark([[(x * 0.2, y * 0.2) for x, y in ONE]], -0.352, 0.59, half)
    return parts


def _back(colour):
    """The back of a card: a panel in a white border, and a field of small diamonds in a thin frame."""
    white = kit.material("white")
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
        parts = [kit._flat("card", [kit._rounded(1, 1.45, 0.11)], kit.material("white"), 0.010, 0.006)]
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
    kit._area("front", (-3, -22, 1), (0, 0, 0), 12, {"coin": 8000, "cards": 500}.get(name, 2200), (1, 0.97, 0.92))
    kit.cutout(EMS[name] * 2)
    print("FRAMES", total)
    kit.frames(folder, first, last, size, samples, ambient=0.3 if name == "coin" else 0, shutter=1.0 if name == "suits" else 0.5)
    if name == "suits":
        soften(folder, first, last)
