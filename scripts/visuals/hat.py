"""Draws the hat that the home's title wears at Christmas: hat.py <picture>, a PNG, which it also packs for the site. A cone of red velvet whose tip falls to the right, with a band and a ball of white fur."""

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from PIL import Image

import pbgo3d as kit

# The middle of the cone, from its band to its tip, and how wide it is there
SPINE = [((0, 0, -0.1), 1.0), ((0, 0, 0.35), 0.93), ((0.04, 0, 0.8), 0.76), ((0.2, 0, 1.2), 0.58), ((0.55, -0.05, 1.44), 0.42), ((0.98, -0.12, 1.36), 0.29), ((1.28, -0.18, 1.02), 0.2), ((1.38, -0.2, 0.68), 0.13)]


def _between(points, t):
    """A smooth way through points, `t` from 0 to 1."""
    points = [points[0], *points, points[-1]]
    t *= len(points) - 3
    i = min(int(t), len(points) - 4)
    a, b, c, d = points[i : i + 4]
    t -= i
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)


def _cone(steps=90, around=120):
    middles, widths = [Vector(point) for point, _ in SPINE], [width for _, width in SPINE]
    vertices, faces = [], []
    for k in range(steps + 1):
        t = k / steps
        middle, width = _between(middles, t), _between(widths, t)
        along = (_between(middles, min(1, t + 0.01)) - _between(middles, max(0, t - 0.01))).normalized()
        side = Vector((0, 1, 0))
        front = side.cross(along).normalized()
        side = along.cross(front)
        for n in range(around):
            angle = 2 * math.pi * n / around
            # The cloth folds where it bends, on the inside of the bend, and hangs in soft waves lower down
            bend = math.exp(-(((t - 0.52) / 0.2) ** 2))
            fold = 0.055 * bend * math.sin(t * 62 + 1.4 * math.sin(angle)) * (0.55 + 0.45 * math.cos(angle))
            wave = 0.022 * math.sin(3 * angle + 5 * t) * math.sin(math.pi * min(1, t * 1.6))
            away = width * (1 + fold + wave)
            vertices.append(middle + (front * math.cos(angle) + side * math.sin(angle)) * away)
    for k in range(steps):
        for n in range(around):
            a, b = k * around + n, k * around + (n + 1) % around
            faces.append((a, b, b + around, a + around))
    faces.append(tuple(range(steps * around, (steps + 1) * around)))
    mesh = bpy.data.meshes.new("cone")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(kit.velvet("#c8141b"))
    for face in mesh.polygons:
        face.use_smooth = True
    return kit._link("cone", mesh)


def _fur(piece, made_of, count, length, seed):
    """Covers a piece with short hair, each a thin curve that leans its own way."""
    rolls = random.Random(seed)
    mesh = piece.data
    areas = [face.area for face in mesh.polygons]
    curve = bpy.data.curves.new("fur", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", 0.006, 0
    curve.use_fill_caps = False
    for face in rolls.choices(mesh.polygons, areas, k=count):
        corners = [mesh.vertices[v].co for v in face.vertices]
        shares = [rolls.random() for _ in corners]
        root = sum((corner * share for corner, share in zip(corners, shares)), Vector()) / sum(shares)
        lean = Vector([rolls.gauss(0, 0.42) for _ in range(3)])
        way = (face.normal + lean).normalized() * length * rolls.uniform(0.6, 1.2)
        curl = Vector([rolls.gauss(0, 0.3) for _ in range(3)]) * length
        strand = curve.splines.new("POLY")
        strand.points.add(3)
        for i, point in enumerate(strand.points):
            t = i / 3
            point.co = (*(root + way * t + curl * t * t), 1)
            point.radius = 1 - 0.75 * t
    curve.materials.append(made_of)
    return kit._link("fur", curve)


def hat():
    white = kit._principled("fur", "#ffffff", 0.75, Subsurface_Weight=0.25, Subsurface_Radius=(0.1, 0.1, 0.1), Subsurface_Scale=0.5, Emission_Color=(1, 1, 1, 1), Emission_Strength=0.16)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.02, minor_radius=0.2, major_segments=120, minor_segments=24, location=(0, 0, -0.05))
    band = bpy.context.object
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.25, segments=48, ring_count=24)
    ball = bpy.context.object
    for piece, stretch in ((band, Matrix.Diagonal((1, 1, 1.15, 1))), (ball, Matrix.Translation((1.4, -0.22, 0.48)))):
        piece.data.transform(Matrix.Translation(piece.location) @ stretch)
        piece.location = (0, 0, 0)
        piece.data.update()
        piece.data.materials.append(white)
    parts = [_cone(), band, _fur(band, white, 42000, 0.1, 3), ball, _fur(ball, white, 14000, 0.1, 4)]
    holder = kit._group("hat", parts)
    # Seen a little from above, so that its band goes round the letter, and worn to the right
    holder.matrix_world = Matrix.Translation((-0.12, 0, -0.55)) @ Matrix.Rotation(math.radians(13), 4, "Y") @ Matrix.Rotation(math.radians(17), 4, "X")
    return holder


if __name__ == "__main__":
    out = Path(sys.argv[1])
    kit.start()
    hat()
    kit.daylight()
    kit.cutout(3.6)
    bpy.context.scene.render.film_transparent = True
    kit.render(out, 512, 512, 40)
    site = Path(__file__).resolve().parents[2] / "packages/ui/src/platform/title/hat.webp"
    Image.open(out).convert("RGBA").resize((256, 256), Image.LANCZOS).save(site, quality=86, method=6)
