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
from PIL import Image, ImageChops, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import engraving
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


# The picture of the die: its side, and how far its middle is from the die, to the left then up, for the room of the throw (`--clip`, `--clip-left` and `--clip-up` of the site).
DIE_SIDE, DIE_ASIDE = 4.8, (0.9, 1.65)

# The die sees the page as a table looked at from above: `right` and `up` on the page, and the reader over it.
RIGHT, UP, READER = X, Z, -Y


def _bounce(t):
    """The height of a thing thrown on a table, `t` from 0 to 1: it falls, jumps twice, less and less, then only rolls."""
    if t < 0.12:
        return 1.1 * (1 - (t / 0.12) ** 2)
    for start, end, top in ((0.12, 0.34, 0.5), (0.34, 0.5, 0.14)):
        if t < end:
            return top * (1 - (2 * (t - start) / (end - start) - 1) ** 2)
    return 0


def die():
    """Flat on its six, it drops out of sight, then comes back, thrown from above and a little from the left: it rolls over the letters, side after side, to its place, spins there on one corner as a top does, and falls on its six."""
    cube = bpy.data.objects.new("die", kit._die_mesh("pure"))
    bpy.context.scene.collection.objects.link(cube)
    holder = centred(cube, 0)
    # The six faces the camera (-y), its pips in two columns.
    cube.rotation_mode = "QUATERNION"
    cube.rotation_quaternion = turn(X, -90)
    wait, fall, away, roll, top = 3, 8, 1, 36, 40
    out = wait + fall + away
    total = out + roll + top
    heading, far = (RIGHT * 0.5 - UP).normalized(), 5.6
    axis = READER.cross(heading)

    def standing(spin, above=0.0):
        """How far from the page the middle of the die is, so that its lowest corner touches it."""
        towards = spin.conjugated() @ READER
        return READER * (0.36 * sum(abs(v) for v in towards) + 0.14 - 0.5 + above)

    # How fast it spins on itself, in degrees a frame: it catches on a corner as it arrives, and slows down. What is left to turn is counted from the end, where it is straight
    speed = [46 * ease((i - out - roll * 0.6) / (roll * 0.45), 2) * (1 - ease((i - out - roll) / (top - 5), 1.7)) for i in range(total)]
    left_to_turn = [sum(speed[i:]) for i in range(total)]

    for i in range(total):
        size = 1
        if i < out:
            # It gets smaller as it falls behind the page, and turns
            t = min(1, max(0, i - wait) / fall)
            spin, place = turn(READER, 100 * t * t) @ turn(X, 150 * t * t), Vector((0, 6 * t * t, 0))
            size = max(0.001, 1 - t**2.2)
        else:
            t, end = min(1, (i - out) / roll), max(0, i - out - roll) / (top - 1)
            left_over = far * (1 - t) ** 1.35
            # It leans on its corner until it slows down, then falls flat, and rocks once
            lean = 1 - ((end - 0.45) / 0.37) ** 2 if end > 0.45 else 1
            if end > 0.82:
                lean = 0.1 * math.sin(math.pi * (end - 0.82) / 0.18)
            spin = turn(READER, -left_to_turn[i]) @ turn(axis, -170 * left_over) @ turn((RIGHT + UP).normalized(), 50 * lean)
            place = -heading * left_over + standing(spin, _bounce(t))
        key(holder, i, spin, place, size)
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


# The letter of the ace, on a square of one unit.
A = [
    [(-0.36, -0.5), (-0.11, 0.5), (0.11, 0.5), (0.36, -0.5), (0.18, -0.5), (0.125, -0.25), (-0.125, -0.25), (-0.18, -0.5)],
    [(-0.087, -0.10), (0.087, -0.10), (0, 0.29)],
]


def _picture(name, values):
    """Values from 0 to 1 as an image of Blender."""
    made = bpy.data.images.new(name, values.shape[1], values.shape[0])
    made.colorspace_settings.name = "Non-Color"
    made.pixels.foreach_set(np.dstack([values] * 3 + [np.ones_like(values)])[::-1].astype("f4").ravel())
    made.update()
    made.pack()
    return made


def _engraved(metal, polished, cut):
    """Gives a metal an engraving: brighter where it is polished, dark at the bottom of its lines, and hardly any relief."""
    tree, slots = metal.node_tree, metal.node_tree.nodes["Principled BSDF"].inputs

    def soft(values, radius):
        return np.asarray(Image.fromarray((values * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(radius)), float) / 255

    def read(name, values):
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = _picture(name, values)
        return node.outputs[0]

    def over(below, colour, where):
        node = tree.nodes.new("ShaderNodeMix")
        node.data_type = "RGBA"
        node.inputs[7].default_value = kit._linear(colour)
        tree.links.new(below, node.inputs[6])
        tree.links.new(where, node.inputs[0])
        return node.outputs[2]

    shine = read("polished", polished)
    colour = over(slots["Base Color"].links[0].from_socket, "#ffd970", shine)
    tree.links.new(over(colour, "#4a2a06", read("cut", cut)), slots["Base Color"])
    rough, bump = tree.nodes.new("ShaderNodeMapRange"), tree.nodes.new("ShaderNodeBump")
    rough.inputs["To Min"].default_value, rough.inputs["To Max"].default_value = 0.34, 0.17
    tree.links.new(shine, rough.inputs[0])
    tree.links.new(rough.outputs[0], slots["Roughness"])
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 1, 0.012
    tree.links.new(read("height", 0.35 + 0.5 * soft(polished, 2.2) - 0.35 * soft(cut, 1.2)), bump.inputs["Height"])
    tree.links.new(bump.outputs[0], slots["Normal"])
    return metal


def _face(made_of, field, reach, around=128, rings=24):
    """A sheet laid on the field of the coin, `reach` wide, that shows a picture of one unit."""
    vertices = [(0, 0, field(0) + 0.0012)]
    for ring in range(1, rings + 1):
        away = reach * ring / rings
        for i in range(around):
            angle = 2 * math.pi * i / around
            vertices.append((away * math.cos(angle), away * math.sin(angle), field(away) + 0.0012))
    faces = [(0, 1 + i, 1 + (i + 1) % around) for i in range(around)]
    for first in range(1, 1 + (rings - 1) * around, around):
        for i in range(around):
            a, b = first + i, first + (i + 1) % around
            faces.append((a, a + around, b + around, b))
    mesh = bpy.data.meshes.new("face")
    mesh.from_pydata(vertices, [], faces)
    places = mesh.uv_layers.new()
    for loop in mesh.loops:
        x, y, _ = vertices[loop.vertex_index]
        places.data[loop.index].uv = (x + 0.5, y + 0.5)
    mesh.materials.append(made_of)
    for face in mesh.polygons:
        face.use_smooth = True
    return kit._link("face", mesh)


def coin():
    """A gold coin with a milled edge, a star on its heads and a horse on its tails, tossed towards the camera for two turns."""
    gold, polished = _metal("coin gold", "#e3b02a", 0.32, 0.24), _metal("coin rim", "#fbd05c", 0.22, 0.08)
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
    # The rim and the edge are polished, and the field is not
    body.data.materials.append(polished)
    for face in body.data.polygons:
        if min(math.hypot(*body.data.vertices[v].co[:2]) for v in face.vertices) > dish - 0.001:
            face.material_index = 1
    # The ground of the faces is a deeper gold than the rim, so that the star reads at the size of a letter
    heads = _face(_engraved(_metal("coin heads", "#bf9620", 0.36, 0.24), *engraving.star()), field, dish - 0.004)
    tails = _face(_engraved(_metal("coin tails", "#bf9620", 0.36, 0.24), *engraving.horse()), field, dish - 0.004)
    tails.matrix_basis = Matrix.Rotation(math.pi, 4, "X")
    parts = [body, heads, tails]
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


def soften(folder, first, last, share, sides):
    """Fades the pictures at some of their `sides`, over a `share` of their width: what comes in or leaves melts away instead of being cut by the edge."""
    for frame in range(first, last + 1):
        path = Path(folder) / f"{frame:04d}.png"
        picture = Image.open(path).convert("RGBA")
        side = picture.width
        ramp = np.clip(np.arange(side) / (side * share), 0, 1)
        ramps = {"top": ramp[:, None], "bottom": ramp[::-1, None], "left": ramp[None], "right": ramp[None, ::-1]}
        fade = np.ones((side, side))
        for name in sides:
            fade = np.minimum(fade, ramps[name])
        picture.putalpha(ImageChops.multiply(picture.getchannel("A"), Image.fromarray((fade * 255).astype("uint8"))))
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
    if name == "die":
        kit.cutout(DIE_SIDE, *DIE_ASIDE)
    else:
        kit.cutout(EMS[name] * 2)
    print("FRAMES", total)
    kit.frames(folder, first, last, size, samples, shutter={"suits": 1.0, "die": 0.45}.get(name, 0.5))
    if name == "suits":
        soften(folder, first, last, 0.16, ("top", "bottom"))
    elif name == "die":
        soften(folder, first, last, 0.14, ("top", "left"))
