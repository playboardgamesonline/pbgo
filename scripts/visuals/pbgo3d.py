"""The kit of the platform's 3D pictures: its materials, pieces, grounds, lights and camera, for Blender (`bpy`).

The rules of the style are the page `docs/design/02-foundations/11-3d-visuals.md`. A picture is a script beside this one that
calls `start()`, places pieces, then `light()`, `camera()` and `render()`: `table.py` is the model to copy.
One unit is the side of a die. Every piece is made standing on z = 0, facing the camera, which looks along +y.
"""

import json
import math
import random
import re
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, geometry, noise

REPO = Path(__file__).resolve().parents[2]

# The palette: a colour, its roughness, its metalness and its coat of varnish.
PALETTE = {
    "red": ("#d8261f", 0.30, 0.0, 0.4),
    "blue": ("#1f4fc0", 0.30, 0.0, 0.4),
    "green": ("#0f7a4a", 0.30, 0.0, 0.4),
    "white": ("#fbf1dc", 0.32, 0.0, 0.4),
    "pure": ("#ffffff", 0.32, 0.0, 0.4),
    "black": ("#17181c", 0.28, 0.0, 0.5),
    "gold": ("#f3c969", 0.30, 0.85, 0.3),
    "silver": ("#cfd6de", 0.28, 0.85, 0.3),
    "ink": ("#101014", 0.30, 0.0, 0.6),
    "paint": ("#101014", 0.75, 0.0, 0.0),
    "milk": ("#f6efe0", 0.30, 0.0, 0.6),
    "cord": ("#e7d4ad", 0.60, 0.0, 0.0),
    "logo-black": ("#121316", 0.38, 0.0, 0.25),
    "logo-white": ("#f7f6f2", 0.35, 0.0, 0.3),
}
# The pips of a die and the print of a card, on each body.
MARK = {"red": "milk", "blue": "milk", "green": "milk", "black": "milk", "white": "ink", "pure": "ink", "gold": "ink", "silver": "ink"}
CARD = {"spade": ("black", "white"), "heart": ("white", "red"), "club": ("blue", "white"), "diamond": ("red", "white")}

WARM = (1.0, 0.92, 0.82)
COOL = (0.55, 0.70, 1.0)


def start(seed=5):
    """An empty scene. Call it first: the same seed gives the same picture."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    view = bpy.context.scene.view_settings
    view.view_transform, view.look = "AgX", "AgX - Medium High Contrast"


# Materials


def _linear(colour):
    channels = [int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels] + [1]


def _principled(name, colour, roughness, metallic=0.0, coat=0.0, **inputs):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    slots = made.node_tree.nodes["Principled BSDF"].inputs
    slots["Base Color"].default_value = _linear(colour)
    slots["Roughness"].default_value = roughness
    slots["Metallic"].default_value = metallic
    slots["Coat Weight"].default_value = coat
    slots["Coat Roughness"].default_value = 0.06
    for slot, value in inputs.items():
        slots[slot.replace("_", " ")].default_value = value
    return made


def material(name):
    """A material of the palette, made once."""
    found = bpy.data.materials.get(name)
    if found:
        return found
    made = _principled(name, *PALETTE[name])
    if name == "white":
        slots = made.node_tree.nodes["Principled BSDF"].inputs
        slots["Subsurface Weight"].default_value = 0.2
        slots["Subsurface Radius"].default_value = (0.09, 0.06, 0.04)
    if name == "paint":
        made.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.25
    if name == "logo-white":
        slots = made.node_tree.nodes["Principled BSDF"].inputs
        slots["Emission Color"].default_value = _linear(PALETTE[name][0])
        slots["Emission Strength"].default_value = 0.4
    return made


def velvet(colour="#ad1d24"):
    return bpy.data.materials.get(f"velvet {colour}") or _principled(
        f"velvet {colour}", colour, 0.85, Sheen_Weight=1.0, Sheen_Roughness=0.4
    )


def snow_material():
    found = bpy.data.materials.get("snow")
    if found:
        return found
    made = _principled("snow", "#eff3fa", 0.55, Subsurface_Weight=0.35, Subsurface_Radius=(0.12, 0.16, 0.22), Subsurface_Scale=0.6)
    _grain(made, scale=38, strength=0.22)
    return made


def _grain(made, scale, strength):
    tree = made.node_tree
    texture = tree.nodes.new("ShaderNodeTexNoise")
    texture.inputs["Scale"].default_value = scale
    texture.inputs["Detail"].default_value = 6
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.05
    tree.links.new(texture.outputs[0], bump.inputs["Height"])
    tree.links.new(bump.outputs[0], tree.nodes["Principled BSDF"].inputs["Normal"])


# Geometry


def _link(name, data):
    made = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(made)
    return made


def _group(name, parts):
    holder = _link(name, None)
    for part in parts:
        part.parent = holder
    return holder


def _lathe(name, profile, made_of, segments=64, bend=None, hollow=False):
    """A profile of (radius, height) turned round the vertical axis. `hollow` is a ring, with no lid, drawn with the segments it is given."""
    vertices, faces, rings = [], [], len(profile)
    for radius, height in profile:
        for k in range(segments):
            angle = 2 * math.pi * k / segments
            vertices.append(bend(radius, height, angle) if bend else (radius * math.cos(angle), radius * math.sin(angle), height))
    for i in range(rings - 1):
        for k in range(segments):
            after = (k + 1) % segments
            faces.append((i * segments + k, i * segments + after, (i + 1) * segments + after, (i + 1) * segments + k))
    if not hollow:
        faces.append(tuple(reversed(range(segments))))
    if not bend and not hollow:
        faces.append(tuple(range((rings - 1) * segments, rings * segments)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(made_of)
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices) == 4
    made = _link(name, mesh)
    if hollow:
        return made
    smooth = made.modifiers.new("smooth", "SUBSURF")
    smooth.levels = smooth.render_levels = 1
    return made


def _flat(name, rings, made_of, thickness, bevel=0.0):
    """Closed outlines, the ones inside others being holes, given a thickness."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.fill_mode = "2D", "BOTH"
    curve.extrude, curve.bevel_depth, curve.bevel_resolution = thickness, bevel, 4
    for ring in rings:
        spline = curve.splines.new("POLY")
        spline.points.add(len(ring) - 1)
        spline.use_cyclic_u = True
        for point, (x, y) in zip(spline.points, ring):
            point.co = (x, y, 0, 1)
    curve.materials.append(made_of)
    return _link(name, curve)


def _tube(name, points, radius, made_of, closed=False):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", radius, 4
    spline = curve.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    spline.use_cyclic_u, spline.use_endpoint_u, spline.order_u = closed, not closed, 4
    for point, place_ in zip(spline.points, points):
        point.co = (*place_, 1)
    curve.materials.append(made_of)
    return _link(name, curve)


def _rounded(width, height, radius, steps=16):
    ring = []
    for x, y, first in (
        (width / 2 - radius, height / 2 - radius, 0),
        (-width / 2 + radius, height / 2 - radius, 90),
        (-width / 2 + radius, -height / 2 + radius, 180),
        (width / 2 - radius, -height / 2 + radius, 270),
    ):
        for i in range(steps + 1):
            angle = math.radians(first + i * 90 / steps)
            ring.append((x + radius * math.cos(angle), y + radius * math.sin(angle)))
    return ring


def _disc(x, y, radius):
    return [(x + radius * math.cos(2 * math.pi * i / 48), y + radius * math.sin(2 * math.pi * i / 48)) for i in range(48)]


def _heart(size, up=1):
    """Two round lobes and two sides almost straight down to a point."""
    lobe, apart, tip = 0.52, 0.46, -0.94
    # Where a line from the tip touches the right lobe, whose middle is at (apart, 0.36)
    middle = Vector((apart, 0.36))
    away = middle - Vector((0, tip))
    low = math.atan2(away.y, away.x) - math.asin(lobe / away.length) - math.pi / 2
    high = math.pi - math.acos(apart / lobe)
    right = []
    touch = middle + lobe * Vector((math.cos(low), math.sin(low)))
    for i in range(16):
        t = i / 16
        side = Vector((0, tip)).lerp(touch, t)
        # A breath of curve, so that the sides are not a triangle's
        out = Vector((math.cos(low), math.sin(low))) * 0.03 * math.sin(math.pi * t)
        right.append(side + out)
    for i in range(33):
        angle = low + (high - low) * i / 32
        right.append(middle + lobe * Vector((math.cos(angle), math.sin(angle))))
    ring = [(p.x, p.y) for p in right] + [(-p.x, p.y) for p in reversed(right[1:-1])]
    return [(size * x, up * size * y) for x, y in ring]


def _stem(size):
    side = [(size * (0.07 + 0.36 * (i / 10) ** 2.2), -size * (0.15 + 0.88 * i / 10)) for i in range(11)]
    return side + [(-x, y) for x, y in reversed(side)]


def _diamond(size):
    ring, corners = [], [(0, 1.12 * size), (0.84 * size, 0), (0, -1.12 * size), (-0.84 * size, 0)]
    for i in range(4):
        a, b = corners[i], corners[(i + 1) % 4]
        for k in range(12):
            t = k / 12
            pinch = 1 - 0.10 * math.sin(math.pi * t)
            ring.append(((a[0] + (b[0] - a[0]) * t) * pinch, (a[1] + (b[1] - a[1]) * t) * pinch))
    return ring


def _suit(name, size):
    """The shapes of a suit, each a list of rings of its own."""
    if name == "heart":
        return [[_heart(size)]]
    if name == "diamond":
        return [[_diamond(size)]]
    if name == "spade":
        return [[[(x, y + 0.12 * size) for x, y in _heart(size * 0.95, -1)]], [_stem(size)]]
    leaf = 0.47 * size
    leaves = [(0, 0.52 * size, leaf), (-0.50 * size, -0.22 * size, leaf), (0.50 * size, -0.22 * size, leaf), (0, 0.05 * size, 0.3 * size)]
    return [[_disc(*one)] for one in leaves] + [[_stem(size)]]


# Pieces

_dice = {}
_PIPS = {
    1: [(0, 0)],
    2: [(-1, -1), (1, 1)],
    3: [(-1, -1), (0, 0), (1, 1)],
    4: [(-1, -1), (1, 1), (-1, 1), (1, -1)],
    5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)],
    6: [(-1, -1), (1, 1), (-1, 1), (1, -1), (-1, 0), (1, 0)],
}
_SIDES = {1: (0, 0, 1), 6: (0, 0, -1), 2: (1, 0, 0), 5: (-1, 0, 0), 3: (0, 1, 0), 4: (0, -1, 0)}


def die(colour="red", top=None):
    """A die with round edges and carved pips. `top` is the value it shows on top, any value without it."""
    key = colour
    if key not in _dice or _dice[key].name not in bpy.data.meshes:
        _dice[key] = _die_mesh(colour)
    made = _link(f"die {colour}", _dice[key])
    value = top or random.randint(1, 6)
    turn = Vector(_SIDES[value]).rotation_difference(Vector((0, 0, 1))).to_matrix()
    turn = Euler((0, 0, random.randrange(4) * math.pi / 2)).to_matrix() @ turn
    made.matrix_basis = Matrix.Translation((0, 0, 0.5)) @ turn.to_4x4()
    return _group("die", [made])


def _die_mesh(colour):
    body, pip = material(colour), material(MARK[colour])
    bpy.ops.mesh.primitive_cube_add(size=1)
    cube = bpy.context.object
    edge = cube.modifiers.new("edge", "BEVEL")
    edge.width, edge.segments, edge.profile = 0.2, 12, 0.5
    cube.data.materials.append(body)
    cube.data.materials.append(pip)
    cutters = []
    for value, side in _SIDES.items():
        normal = Vector(side)
        across = Vector((0, 1, 0)) if normal.x else Vector((1, 0, 0))
        along = normal.cross(across)
        radius = 0.135 if value == 1 else 0.092
        for a, b in _PIPS[value]:
            where = normal * (0.5 + radius * 0.45) + across * a * 0.23 + along * b * 0.23
            bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=radius, location=where)
            cutter = bpy.context.object
            cutters.append(cutter)
    return _carved(cube, cutters, f"die {colour}")


def _carved(shape, cutters, name):
    """The mesh of a die: a shape that has the materials of its body and of its marks, with the cutters taken off it."""
    for cutter in cutters:
        for made_of in shape.data.materials:
            cutter.data.materials.append(made_of)
        for face in cutter.data.polygons:
            face.material_index = 1
    bpy.ops.object.select_all(action="DESELECT")
    for cutter in cutters:
        cutter.select_set(True)
    bpy.context.view_layer.objects.active = cutters[0]
    bpy.ops.object.join()
    cutter = bpy.context.object
    carve = shape.modifiers.new("carve", "BOOLEAN")
    # The EXACT solver gives an empty mesh with the `bpy` of pip.
    carve.operation, carve.object, carve.solver = "DIFFERENCE", cutter, "MANIFOLD"
    mesh = bpy.data.meshes.new_from_object(shape.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(cutter)
    bpy.data.objects.remove(shape)
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.set_sharp_from_angle(angle=math.radians(35))
    mesh.name = name
    return mesh


# The numbers of a ten-sided die round one of its tips, clockwise for who looks at it. The side opposite to a number has nine less it, so the odd ones are round the other tip.
_ROUND = (0, 8, 2, 6, 4)
# Its shape for a girth of radius 1: how high its tips are and how far the zigzag of its girth goes up and down. Its corners all lie on one sphere, as on a real one: the sides meet at right angles along the girth.
_ZIGZAG = 1 / math.sqrt(((1 + math.cos(math.pi / 5)) / (1 - math.cos(math.pi / 5))) ** 2 - 1)
_TIP = math.sqrt(1 + _ZIGZAG**2)
# How far its sides lean from its girth, and what makes it 1 high when it lies on one.
_LEAN = math.atan(_TIP + _ZIGZAG)
_TEN = 1 / (2 * _TIP * math.cos(_LEAN))


def d10(colour="red", top=None):
    """A ten-sided die with round edges and carved numbers, from 0 to 9, that lies on a side. `top` is the number it shows, upright for the reader, any number without it."""
    made = _link(f"d10 {colour}", d10_mesh(colour))
    made.matrix_basis = Matrix.Translation((0, 0, 0.5)) @ lying(random.randrange(10) if top is None else top).to_matrix().to_4x4()
    return _group("d10", [made])


def _side(number):
    """A side of a ten-sided die: to the right of its number, up for it (toward a tip) and out of the die, as the rows of a matrix."""
    even = number if number in _ROUND else 9 - number
    round_ = -2 * math.pi * _ROUND.index(even) / 5
    lean, ahead = Vector((math.cos(round_), math.sin(round_), 0)), Vector((0, 0, 1))
    out, up = math.sin(_LEAN) * lean + math.cos(_LEAN) * ahead, math.sin(_LEAN) * ahead - math.cos(_LEAN) * lean
    return Matrix((up.cross(out), up, out) if even == number else (up.cross(out), -up, -out))


def lying(number):
    """How a ten-sided die is turned when it lies with a number on top, upright for the reader."""
    return _side(number).to_quaternion()


def d10_solid(rounded=12):
    """A ten-sided die with no number on it, round its middle, its tips up and down: an object whose edges are rounded in so many steps."""
    corners = [(0, 0, _TIP), (0, 0, -_TIP)] + [(math.cos(i * math.pi / 5), math.sin(i * math.pi / 5), _ZIGZAG if i % 2 else -_ZIGZAG) for i in range(10)]
    faces = [(0, 2 + (i - 1) % 10, 2 + i, 2 + (i + 1) % 10) if i % 2 == 0 else (1, 2 + (i + 1) % 10, 2 + i, 2 + (i - 1) % 10) for i in range(10)]
    solid = bpy.data.meshes.new("d10")
    solid.from_pydata([_TEN * Vector(corner) for corner in corners], [], faces)
    # As round an edge everywhere: two sides that meet at a tip are less turned from one another than two that meet along the girth, which are at right angles
    bend = _side(0).row[2].angle(_side(8).row[2])
    weights = solid.attributes.new("bevel_weight_edge", "FLOAT", "EDGE")
    for line in solid.edges:
        weights.data[line.index].value = math.tan(bend / 2) if min(line.vertices) < 2 else 1
    shape = _link("d10", solid)
    edge = shape.modifiers.new("edge", "BEVEL")
    edge.width, edge.segments, edge.profile, edge.limit_method = 0.13, rounded, 0.5, "WEIGHT"
    return shape


def d10_mesh(colour):
    """The shape of a ten-sided die and of its numbers, as `d10_solid` holds it. Made once."""
    found = bpy.data.meshes.get(f"d10 {colour}")
    if found:
        return found
    shape = d10_solid()
    shape.data.materials.append(material(colour))
    # A number has a flat foot, which mirrors a lamp whole: in ink it would go as white as the die when it turns to it
    shape.data.materials.append(material("paint" if MARK[colour] == "ink" else MARK[colour]))
    cutters = []
    for number, outline in json.loads((Path(__file__).resolve().parent / "figures.json").read_text()).items():
        underlined = number in "69"
        cutter = _figure(outline, 0.45, underlined)
        # The number is where its side is the widest, nearer the girth than the tip, and a little higher with its line
        cutter.matrix_basis = _side(int(number)).transposed().to_4x4() @ Matrix.Translation((0, -0.08 if underlined else -0.155, 0.5))
        cutters.append(cutter)
    carved = _link("d10", _carved(shape, cutters, "d10"))
    # Its sides are flat to the light up to their edges, whatever the shape of the numbers cut in them
    carved.modifiers.new("even", "WEIGHTED_NORMAL").keep_sharp = True
    mesh = bpy.data.meshes.new_from_object(carved.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(carved)
    mesh.name = f"d10 {colour}"
    return mesh


def _figure(outline, height, underlined=False, deep=0.04):
    """A figure of the site's titles, `height` high, as a solid to carve with: its middle on the origin, and as `deep` under it."""
    rings, at = [], Vector((0, 0))
    for step, numbers in re.findall(r"([MLC])([^A-Z]*)", outline):
        points = [Vector(pair) for pair in zip(*[map(float, numbers.split())] * 2)]
        if step == "M":
            rings.append([])
        if step == "C":
            rings[-1] += geometry.interpolate_bezier(at, *points, 9)[1:-1]
        at = points[-1]
        # An outline comes back to where it begins
        if not rings[-1] or at != rings[-1][0]:
            rings[-1].append(at)
    # `figures.json` has them in Geist at the weight of the titles, 710 high from the foot of the line
    wide = [point.x for ring in rings for point in ring]
    middle = Vector(((min(wide) + max(wide)) / 2, 355))
    if underlined:
        rings.append([middle + Vector(corner) for corner in ((-170, -475), (170, -475), (170, -410), (-170, -410))])
    shape = _flat("figure", [[(point - middle) * height / 710 for point in ring] for ring in rings], None, 0.06)
    solid = bpy.data.meshes.new_from_object(shape.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    solid.materials.clear()
    bpy.data.objects.remove(shape)
    solid.transform(Matrix.Translation((0, 0, 0.06 - deep)))
    # Blender gives its two faces and its sides apart from one another, some inside out
    whole = bmesh.new()
    whole.from_mesh(solid)
    bmesh.ops.remove_doubles(whole, verts=whole.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(whole, faces=whole.faces)
    whole.to_mesh(solid)
    whole.free()
    return _link("figure", solid)


def card(suit="heart", size=1.0, lean=18):
    """A playing card that stands and leans back by `lean` degrees (90 lies flat, face up). No figure and no letter: the suit alone."""
    body, print_ = (material(name) for name in CARD[suit])
    parts = [_flat("card", [_rounded(1, 1.45, 0.11)], body, 0.012, 0.006)]
    frame = _flat("card frame", [_rounded(0.88, 1.33, 0.075), _rounded(0.845, 1.295, 0.06)], print_, 0.002)
    frame.matrix_basis = Matrix.Translation((0, 0, 0.021))
    parts.append(frame)
    for scale, x, y, turn in ((0.27, 0, 0, 0), (0.072, -0.315, 0.51, 0), (0.072, 0.315, -0.51, math.pi)):
        for i, shape in enumerate(_suit(suit, scale)):
            mark = _flat("card suit", shape, print_, 0.003)
            mark.matrix_basis = Matrix.Translation((x, y, 0.021 + i * 0.0004)) @ Matrix.Rotation(turn, 4, "Z")
            parts.append(mark)
    stand = Matrix.Scale(size, 4) @ Matrix.Rotation(math.radians(90 - lean), 4, "X") @ Matrix.Translation((0, 0.725, 0))
    for part in parts:
        part.matrix_basis = stand @ part.matrix_basis
    return _group("card", parts)


def pawn(colour="blue"):
    """The classic pawn: a foot, a collar and a ball. Never a meeple."""
    foot = [(0.02, 0), (0.24, 0), (0.265, 0.03), (0.265, 0.08), (0.23, 0.12), (0.17, 0.17), (0.125, 0.27), (0.095, 0.42)]
    collar = [(0.09, 0.50), (0.15, 0.52), (0.15, 0.55), (0.09, 0.57)]
    ball = [(0.165 * math.sin(math.pi * i / 12), 0.70 - 0.165 * math.cos(math.pi * i / 12)) for i in range(2, 13)]
    ball[-1] = (0.004, ball[-1][1])
    return _group("pawn", [_lathe("pawn", foot + collar + ball, material(colour), 48)])


def token(colour="red"):
    profile = [(0.02, 0), (0.25, 0), (0.28, 0.03), (0.28, 0.07), (0.25, 0.10), (0.21, 0.10), (0.20, 0.085), (0.02, 0.085)]
    return _group("token", [_lathe("token", profile, material(colour))])


def tokens(colours):
    """A stack of tokens, a little out of line."""
    parts = []
    for i, colour in enumerate(colours):
        one = token(colour)
        one.location = (random.uniform(-0.025, 0.025), random.uniform(-0.025, 0.025), i * 0.102)
        parts.append(one)
    return _group("tokens", parts)


def coin(metal="silver"):
    """A plain coin with a rim: it carries no suit."""
    profile = [(0.02, 0), (0.26, 0), (0.29, 0.02), (0.30, 0.035), (0.29, 0.05), (0.26, 0.07), (0.245, 0.07), (0.24, 0.052), (0.02, 0.052)]
    return _group("coin", [_lathe("coin", profile, material(metal), 72)])


def bag(colour="#ad1d24"):
    """A velvet draw bag tied with a cord."""
    profile = [(0.05, 0.0), (0.34, 0.0), (0.50, 0.05), (0.59, 0.18), (0.61, 0.34), (0.56, 0.52), (0.45, 0.68), (0.31, 0.82), (0.20, 0.92)]
    profile += [(0.165, 0.98), (0.20, 1.04), (0.29, 1.13), (0.36, 1.21), (0.35, 1.215), (0.26, 1.13), (0.15, 1.02)]

    def folds(radius, height, angle):
        gathered = max(0, min(1, (height - 0.35) / 0.55))
        fold = 1 + gathered * 0.13 * math.cos(11 * angle + 0.6 * math.sin(2 * angle))
        fold += 0.035 * math.sin(3 * angle + 5 * height) + 0.02 * math.sin(5 * angle + 9 * height)
        slump = 0.05 * math.sin(angle + 1) * max(0, height - 0.4)
        frill = 0.03 * math.cos(11 * angle) if height > 1.1 else 0
        return radius * fold * math.cos(angle) + 0.05 * height**2, radius * fold * math.sin(angle), height + slump + frill

    cord = material("cord")
    parts = [_lathe("bag", profile, velvet(colour), 132, folds)]
    for lift in (-0.025, 0.025):
        ring = [(0.05 + 0.20 * math.cos(2 * math.pi * i / 24), 0.20 * math.sin(2 * math.pi * i / 24), 0.98 + lift) for i in range(24)]
        parts.append(_tube("cord", ring, 0.026, cord, True))
    for side, length in ((-1, 0.62), (1, 0.50)):
        hang = [(0.05, -0.2, 0.98), (0.05 + side * 0.07, -0.33, 0.97), (0.05 + side * 0.13, -0.50, 0.84)]
        hang += [(0.05 + side * 0.17, -0.62, 0.66), (0.05 + side * 0.20, -0.655, 0.98 - length)]
        parts.append(_tube("cord", hang, 0.022, cord))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.048, location=hang[-1])
        knot = bpy.context.object
        knot.data.materials.append(cord)
        bpy.ops.object.shade_smooth()
        parts.append(knot)
        loop = [(0.05, -0.21, 0.99), (0.05 + side * 0.10, -0.30, 1.07), (0.05 + side * 0.24, -0.33, 1.04)]
        loop += [(0.05 + side * 0.22, -0.33, 0.93), (0.05 + side * 0.08, -0.29, 0.94), (0.05, -0.21, 0.98)]
        parts.append(_tube("cord", loop, 0.022, cord))
    return _group("bag", parts)


def _logo(height):
    """The outlines of the letters of the logo, `height` high, round the origin."""
    source = (REPO / "packages/ui/src/platform/logo.tsx").read_text()
    letters, scale = [], height / 299.9
    for outline in re.findall(r'^\s*"(M[^"]+)"', source, re.M):
        numbers = [float(n) for n in re.findall(r"-?(?:\d+\.?\d*|\.\d+)", outline)]
        x, y, ring = 0.0, 0.0, []
        for dx, dy in zip(numbers[::2], numbers[1::2]):
            x, y = x + dx, y + dy
            ring.append(((x - 140) * scale, -(y - 149.95) * scale))
        letters.append(ring)
    return letters


def logo_block(size=3.0):
    """The logo of the site as a block: white letters cut into a black square with round corners, exactly in its middle."""
    letters = _logo(size * 0.77)
    tile = _flat("logo tile", [_rounded(size, size, size * 0.187)] + letters, material("logo-black"), 0.19, 0.004)
    face = _flat("logo letters", [_rounded(size * 0.9, size * 0.9, size * 0.133)], material("logo-white"), 0.10)
    face.matrix_basis = Matrix.Translation((0, 0, 0.079))
    stand = Matrix.Translation((0, 0, size / 2)) @ Matrix.Rotation(math.radians(84), 4, "X")
    for part in (tile, face):
        part.matrix_basis = stand @ part.matrix_basis
    return _group("logo", [tile, face])


# Grounds and skies


def _sky():
    """Black above, a breath of navy at the horizon."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 64, 14), rotation=(math.pi / 2, 0, 0))
    plane = bpy.context.object
    plane.name, plane.scale = "sky", (240, 60, 1)
    made = bpy.data.materials.new("sky")
    made.use_nodes = True
    tree = made.node_tree
    tree.nodes.clear()
    out, glow, ramp, place_, split = (
        tree.nodes.new(f"ShaderNode{kind}") for kind in ("OutputMaterial", "Emission", "ValToRGB", "TexCoord", "SeparateXYZ")
    )
    tree.links.new(place_.outputs["Generated"], split.inputs[0])
    tree.links.new(split.outputs["Y"], ramp.inputs[0])
    tree.links.new(ramp.outputs[0], glow.inputs[0])
    tree.links.new(glow.outputs[0], out.inputs[0])
    low, high = ramp.color_ramp.elements
    low.position, low.color = 0.26, (0.0022, 0.0052, 0.017, 1)
    high.position, high.color = 0.62, (0.0009, 0.0010, 0.0015, 1)
    plane.data.materials.append(made)


def _ground(made_of, height):
    steps, width = 260, 60
    vertices = []
    for i in range(steps + 1):
        for j in range(steps + 1):
            x, y = (i / steps - 0.5) * width, -14 + (j / steps) ** 1.5 * 60
            vertices.append((x, y, height(x, y)))
    row = steps + 1
    faces = [(i * row + j, (i + 1) * row + j, (i + 1) * row + j + 1, i * row + j + 1) for i in range(steps) for j in range(steps)]
    mesh = bpy.data.meshes.new("ground")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(made_of)
    for face in mesh.polygons:
        face.use_smooth = True
    return _link("ground", mesh)


def night_ground():
    """The ground of every season: a dark, matte cloth under the night, flat where the pieces stand."""
    _sky()
    cloth = _principled("night cloth", "#1a2440", 0.75, Sheen_Weight=0.35, Sheen_Roughness=0.5)
    _grain(cloth, scale=60, strength=0.12)
    _ground(cloth, lambda x, y: 0.5 * noise.noise(Vector((x * 0.12, y * 0.12, 3))) * min(1, max(0, (math.hypot(x, y) - 6) / 8)))


def snow_ground():
    """The ground of the Christmas picture: soft drifts, flat where the pieces stand."""
    _sky()

    def drift(x, y):
        far = max(0, y - 7)
        rough = 0.55 * noise.noise(Vector((x * 0.16, y * 0.16, 3))) + 0.16 * noise.noise(Vector((x * 0.6, y * 0.6, 5)))
        near = rough * min(1, max(0, (math.hypot(x, y) - 2.2) / 4))
        return near + 0.03 * far + 0.7 * noise.noise(Vector((x * 0.09, y * 0.09, 11))) * min(1, far / 8)

    _ground(snow_material(), drift)


def felt_table(half, fade, colour="#55565c"):
    """A table of dark grey felt with no edge, a long oval: it fades out round the pieces, so that the picture sits on any ground. `half` is half its length and half its depth, `fade` between which shares of them it fades out."""
    felt = _principled("felt", colour, 0.95)
    _grain(felt, 60, 0.25)
    tree = felt.node_tree
    where, size, fading, clear, mix = (tree.nodes.new(f"ShaderNode{kind}") for kind in ("TexCoord", "VectorMath", "MapRange", "BsdfTransparent", "MixShader"))
    size.operation = "LENGTH"
    fading.interpolation_type = "SMOOTHERSTEP"
    fading.inputs["From Min"].default_value, fading.inputs["From Max"].default_value = fade
    fading.inputs["To Min"].default_value, fading.inputs["To Max"].default_value = 0, 1
    tree.links.new(where.outputs["Object"], size.inputs[0])
    tree.links.new(size.outputs["Value"], fading.inputs["Value"])
    tree.links.new(fading.outputs[0], mix.inputs[0])
    tree.links.new(tree.nodes["Principled BSDF"].outputs[0], mix.inputs[1])
    tree.links.new(clear.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], tree.nodes["Material Output"].inputs[0])
    top = _flat("table", [_disc(0, 0, 1)], felt, 0.02)
    top.scale = (*half, 1)
    top.location.z = -0.02


def place(piece, x, y, turn=0, tilt=(0, 0), sink=0.0, on=0.0):
    """Puts a piece on the ground: `turn` and `tilt` in degrees, `sink` how deep it goes in (snow), `on` what it stands on.

    The lowest point of the piece touches the ground whatever its tilt: nothing floats.
    """
    piece.matrix_basis = (
        Matrix.Translation((x, y, 0))
        @ Matrix.Rotation(math.radians(turn), 4, "Z")
        @ Euler((math.radians(tilt[0]), math.radians(tilt[1]), 0)).to_matrix().to_4x4()
    )
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    lowest = math.inf
    for part in piece.children_recursive:
        if part.type not in ("MESH", "CURVE"):
            continue
        shape = part.evaluated_get(graph)
        mesh = shape.to_mesh()
        lowest = min([lowest] + [(part.matrix_world @ v.co).z for v in mesh.vertices])
        shape.to_mesh_clear()
    piece.location.z = _height(graph, x, y) + on - sink - lowest
    return piece


def _height(graph, x, y):
    ground = bpy.data.objects.get("ground")
    if not ground:
        return 0
    hit, point, _, _ = ground.evaluated_get(graph).ray_cast(Vector((x, y, 30)), Vector((0, 0, -1)))
    return point.z if hit else 0


# Light, camera, render


def _area(name, where, to, size, power, colour):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.size, lamp.energy, lamp.color = size, power, colour
    made = _link(name, lamp)
    made.location = where
    made.rotation_euler = (Vector(to) - Vector(where)).to_track_quat("-Z", "Y").to_euler()


def light(target=(0, 0, 1), power=1.0):
    """The light of every picture: a warm key from the left, cold moonlight from the right and from behind."""
    x, y, z = target
    _area("key", (x - 7, y - 9, z + 6), target, 4, 760 * power, WARM)
    _area("fill", (x + 9, y - 3, z + 4), target, 5, 230 * power, COOL)
    _area("rim", (x + 5, y + 12, z + 7), target, 6, 900 * power, COOL)
    _area("side", (x - 9, y - 1, z + 1), target, 6, 130 * power, WARM)
    _area("far", (x - 14, y + 20, z + 14), (x, y + 26, 0), 14, 1500 * power, (0.42, 0.58, 1.0))


def daylight():
    """The light of a white piece seen close, on the black of the site: neutral, from everywhere, with a lamp at the left that keeps its edges round."""
    room = bpy.data.worlds.new("daylight")
    room.use_nodes = True
    slots = room.node_tree.nodes["Background"].inputs
    slots["Color"].default_value, slots["Strength"].default_value = (1, 1, 1, 1), 0.5
    bpy.context.scene.world = room
    _area("key", (-6, -9, 8), (0, 0, 0), 4, 720, (1, 1, 1))
    _area("front", (-2, -20, 2), (0, 0, 0), 10, 1350, (1, 1, 1))
    # Keeps a white white and a blue blue, where the look of the scenes would turn them grey
    view = bpy.context.scene.view_settings
    view.look, view.view_transform = "None", "Khronos PBR Neutral"


def black_ground():
    """Has the camera see black where the room is: the room still lights the pieces."""
    tree = bpy.context.scene.world.node_tree
    ray, dark, mix = (tree.nodes.new(f"ShaderNode{kind}") for kind in ("LightPath", "Background", "MixShader"))
    dark.inputs["Color"].default_value = (0, 0, 0, 1)
    tree.links.new(ray.outputs["Is Camera Ray"], mix.inputs[0])
    tree.links.new(tree.nodes["Background"].outputs[0], mix.inputs[1])
    tree.links.new(dark.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], tree.nodes["World Output"].inputs[0])


def studio():
    """The light of bare metal seen close, which shows only what is round it: a room that goes softly from a warm white over the piece to a brown floor, a large soft lamp, and two thin ones that draw its edges."""
    room = bpy.data.worlds.new("studio")
    room.use_nodes = True
    tree = room.node_tree
    where, split, ramp = (tree.nodes.new(f"ShaderNode{kind}") for kind in ("TexCoord", "SeparateXYZ", "ValToRGB"))
    up = tree.nodes.new("ShaderNodeMapRange")
    up.inputs["From Min"].default_value, up.inputs["From Max"].default_value = -1, 1
    tree.links.new(where.outputs["Generated"], split.inputs[0])
    tree.links.new(split.outputs["Z"], up.inputs["Value"])
    tree.links.new(up.outputs[0], ramp.inputs[0])
    tree.links.new(ramp.outputs[0], tree.nodes["Background"].inputs[0])
    low, high = ramp.color_ramp.elements
    low.position, low.color = 0.30, (0.10, 0.075, 0.045, 1)
    high.position, high.color = 0.84, (1.0, 0.96, 0.87, 1)
    for position, colour in ((0.47, (0.12, 0.105, 0.08, 1)), (0.62, (0.24, 0.225, 0.19, 1))):
        ramp.color_ramp.elements.new(position).color = colour
    ramp.color_ramp.interpolation = "EASE"
    bpy.context.scene.world = room
    _area("key", (-5, -7, 7), (0, 0, 0), 5, 260, (1, 0.96, 0.88))
    _area("line", (6, -5, 1), (0, 0, 0), 1.2, 260, (1, 0.96, 0.9))
    _area("rim", (-6, 3, 2), (0, 0, 0), 2.5, 500, (1, 0.9, 0.75))


def camera(where=(0, -24, 3.4), look=(0, 0, 2.6), lens=43, focus=None, blur=2.2):
    """A low camera with a long lens. `focus` is the point that is sharp (what it looks at, without it), `blur` the aperture."""
    lens_ = bpy.data.cameras.new("camera")
    made = _link("camera", lens_)
    made.location = where
    made.rotation_euler = (Vector(look) - Vector(where)).to_track_quat("-Z", "Y").to_euler()
    lens_.lens, lens_.dof.use_dof, lens_.dof.aperture_fstop = lens, True, blur
    lens_.dof.focus_distance = (Vector(focus or look) - Vector(where)).length
    bpy.context.scene.camera = made


def cutout(left, right, up, down):
    """The camera of a piece alone, on a transparent ground: how far the picture goes from the origin on each side, in units."""
    distance, lens = 16, 110
    width, height = left + right, up + down
    camera(where=(0, -distance, 0), look=(0, 0, 0), lens=lens)
    view = bpy.context.scene.camera.data
    view.dof.use_dof = False
    # Blender counts the lens and the shifts on the longest side
    longest = max(width, height)
    view.sensor_width = longest * lens / distance
    view.shift_x, view.shift_y = (right - left) / 2 / longest, (up - down) / 2 / longest
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = round(1000 * width / longest), round(1000 * height / longest)


def _prepare(samples):
    scene = bpy.context.scene
    if not scene.world:
        scene.world = bpy.data.worlds.new("night")
        scene.world.use_nodes = True
        scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    scene.render.engine = "CYCLES"
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.adaptive_threshold = samples, True, 0.03
    scene.render.image_settings.file_format = "PNG"
    return scene


def render(out, width=1440, height=720, samples=48, keep=None):
    """Draws the picture, a PNG. `keep` also saves the scene as a `.blend`, to open and move by hand."""
    scene = _prepare(samples)
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.filepath = str(Path(out).resolve())
    if keep:
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(keep).resolve()))
    bpy.ops.render.render(write_still=True)


def frames(folder, first, last, size=400, samples=48, shutter=0.5, clear=True):
    """Draws a move, one PNG a frame, blurred by its own speed as a film is, in the shape that `cutout` gave.

    `size` is the longest side of a picture, in pixels.
    `shutter` is how much of a frame the blur lasts.
    `clear` is for a transparent ground. Without it the camera sees the world behind the pieces, for a move that is made into a film: its ground is black with `black_ground`.
    """
    scene = _prepare(samples)
    scene.render.film_transparent = clear
    scene.render.image_settings.color_mode = "RGBA" if clear else "RGB"
    longest = max(scene.render.resolution_x, scene.render.resolution_y)
    scene.render.resolution_x, scene.render.resolution_y = (round(v * size / longest) for v in (scene.render.resolution_x, scene.render.resolution_y))
    scene.render.use_motion_blur, scene.render.motion_blur_shutter = True, shutter
    scene.render.use_persistent_data = True
    for frame in range(first, last + 1):
        scene.frame_set(frame)
        scene.render.filepath = str(Path(folder).resolve() / f"{frame:04d}.png")
        bpy.ops.render.render(write_still=True)
