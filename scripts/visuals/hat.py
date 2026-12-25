"""Draws the hat that the home's title wears at Christmas: hat.py <picture>, a PNG, which it also packs for the site. In lacquer, as every piece is: a red cone whose tip falls to the right, a white band and a white ball."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from PIL import Image

import pbgo3d as kit

# The middle of the cone, from its band to its tip, and how wide it is there
SPINE = [((0, 0, -0.1), 1.0), ((0, 0, 0.35), 0.96), ((0.04, 0, 0.8), 0.82), ((0.2, 0, 1.2), 0.66), ((0.55, -0.05, 1.44), 0.5), ((0.98, -0.12, 1.36), 0.36), ((1.28, -0.18, 1.02), 0.25), ((1.38, -0.2, 0.68), 0.18)]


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
            # It folds where it bends, on the inside of the bend, and hangs in soft waves lower down
            bend = math.exp(-(((t - 0.52) / 0.2) ** 2))
            fold = 0.05 * bend * math.sin(t * 40 + 1.2 * math.sin(angle)) * (0.55 + 0.45 * math.cos(angle))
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
    mesh.materials.append(kit.material("red"))
    for face in mesh.polygons:
        face.use_smooth = True
    return kit._link("cone", mesh)


def hat():
    white = kit.material("pure")
    bpy.ops.mesh.primitive_torus_add(major_radius=0.98, minor_radius=0.25, major_segments=160, minor_segments=40, location=(0, 0, -0.05))
    band = bpy.context.object
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.32, segments=64, ring_count=32, location=(1.36, -0.2, 0.5))
    ball = bpy.context.object
    for piece in (band, ball):
        piece.data.materials.append(white)
        for face in piece.data.polygons:
            face.use_smooth = True
    holder = kit._group("hat", [_cone(), band, ball])
    # Seen a little from above, so that its band goes round the letter, and worn to the right
    holder.matrix_world = Matrix.Translation((-0.12, 0, -0.55)) @ Matrix.Rotation(math.radians(9), 4, "Y") @ Matrix.Rotation(math.radians(14), 4, "X")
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
