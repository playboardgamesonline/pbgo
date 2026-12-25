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
    kit._grain(made, scale=55, strength=0.035)
    return made


# The figure of the heads, on a square of one unit.
ONE = [(-0.24, 0.25), (0.03, 0.5), (0.17, 0.5), (0.17, -0.36), (0.31, -0.36), (0.31, -0.5), (-0.23, -0.5), (-0.23, -0.36), (-0.03, -0.36), (-0.03, 0.27), (-0.15, 0.16)]


def coin():
    """A coin of two metals with a milled edge, a figure on its heads and the logo on its tails, tossed towards the camera for two turns."""
    gold, silver = _metal("coin gold", "#e2b04a", 0.24), _metal("coin silver", "#b9bfc8", 0.34)
    polished = _metal("coin relief", "#f2f4f7", 0.16)
    rim, core, thick, reeds = 0.60, 0.425, 0.075, 96

    def milled(radius, height, angle):
        if radius > rim - 0.004:
            radius -= 0.011 * (0.5 + 0.5 * math.cos(reeds * angle))
        return radius * math.cos(angle), radius * math.sin(angle), height

    field = thick - 0.022
    half = [(core, field - 0.02), (core + 0.008, field), (rim - 0.062, field), (rim - 0.05, thick - 0.004), (rim - 0.04, thick), (rim - 0.016, thick), (rim - 0.004, thick - 0.008), (rim, thick - 0.018)]
    ring = kit._lathe("coin ring", [(r, -z) for r, z in half] + [(r, z) for r, z in reversed(half)], gold, reeds * 8, milled, True)
    disc = [(0.0005, field - 0.004), (core - 0.03, field - 0.004), (core - 0.012, field + 0.006), (core - 0.002, field - 0.004), (core, field - 0.02)]
    middle = kit._lathe("coin core", [(r, -z) for r, z in disc] + [(r, z) for r, z in reversed(disc)], silver, 256, None, True)
    parts = [ring, middle]
    figure = [[(x * 0.56, y * 0.56) for x, y in ONE]]
    for rings, side in ((figure, 0), (kit._logo(0.52), 180)):
        flip = Matrix.Rotation(math.radians(side), 4, "X")
        struck = kit._flat("coin relief", rings, polished, 0.022)
        # Struck and not cut: every edge of the relief is a soft slope
        bpy.ops.object.select_all(action="DESELECT")
        struck.select_set(True)
        bpy.context.view_layer.objects.active = struck
        bpy.ops.object.convert(target="MESH")
        struck = bpy.context.object
        one = struck.modifiers.new("one", "REMESH")
        one.mode, one.voxel_size, one.use_smooth_shade = "VOXEL", 0.004, True
        soft = struck.modifiers.new("soft", "SMOOTH")
        soft.factor, soft.iterations = 0.5, 6
        struck.matrix_basis = flip @ Matrix.Translation((0, 0, field))
        parts.append(struck)
        for k in range(24):
            angle = 2 * math.pi * k / 24
            bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=0.017)
            bead = bpy.context.object
            bead.data.materials.append(gold)
            bpy.ops.object.shade_smooth()
            bead.matrix_basis = flip @ Matrix.Translation((0.482 * math.cos(angle), 0.482 * math.sin(angle), field)) @ Matrix.Scale(0.7, 4, Z)
            parts.append(bead)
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


def _face(suit):
    """The face of a card: one large suit, and a small one in two corners."""
    ink = kit._principled("print", "#0b0b0e" if suit in ("spade", "club") else kit.PALETTE["red"][0], 0.65)
    parts = []
    for size, x, y, half in ((0.30, 0, 0, 0), (0.085, -0.36, 0.56, 0), (0.085, 0.36, -0.56, math.pi)):
        for i, shape in enumerate(kit._suit(suit, size)):
            mark = kit._flat("card suit", shape, ink, 0.002)
            mark.matrix_basis = Matrix.Translation((x, y, i * 0.0004)) @ Matrix.Rotation(half, 4, "Z")
            parts.append(mark)
    return parts


def _back(colour):
    """The back of a card: a panel in a white border, a field of small diamonds and the logo in a round frame."""
    white = kit.material("white")
    panel = kit._principled(f"card back {colour}", colour, 0.55)
    parts = [kit._flat("card panel", [kit._rounded(0.87, 1.32, 0.07)], panel, 0.002)]
    layer = lambda part, z: (setattr(part, "location", (0, 0, z)), parts.append(part))
    layer(kit._flat("card line", [kit._rounded(0.80, 1.25, 0.045), kit._rounded(0.775, 1.225, 0.035)], white, 0.001), 0.002)
    step, diamonds = 0.105, []
    for row in range(-12, 13):
        for column in range(-8, 9):
            x, y = (column + (row % 2) / 2) * step, row * step / 2 * 1.15
            if abs(x) < 0.345 and abs(y) < 0.57 and math.hypot(x, y) > 0.315:
                diamonds.append([(x, y + 0.030), (x + 0.024, y), (x, y - 0.030), (x - 0.024, y)])
    layer(kit._flat("card diamonds", diamonds, white, 0.001), 0.002)
    layer(kit._flat("card ring", [kit._disc(0, 0, 0.285), kit._disc(0, 0, 0.262)], white, 0.001), 0.002)
    layer(kit._flat("card logo", kit._logo(0.36), white, 0.001), 0.002)
    return parts


def cards():
    """A small fan, one card showing its face and the other its back: it closes and opens again on a spring."""
    holders = []
    for side in ("face", "back"):
        parts = [kit._flat("card", [kit._rounded(1, 1.45, 0.11)], kit.material("white"), 0.010, 0.006)]
        for part in _face("spade") if side == "face" else _back("#143a9c"):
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
    kit.frames(folder, first, last, size, samples, ambient=0.25 if name == "coin" else 0, shutter=1.0 if name == "suits" else 0.5)
    if name == "suits":
        soften(folder, first, last)
