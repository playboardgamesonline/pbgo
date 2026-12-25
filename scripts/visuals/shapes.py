"""Soft shapes for the 3D pictures: volumes written as distances to a surface, melted into each other, then turned into meshes.

A shape is an array: how far each point of a `Grid` is from the surface, less than zero inside. `join`, `meet` and `carve` put two
shapes together with a rounded edge, which is what gives a character its smooth, full look, and `solid` makes the object.
"""

import math

import bpy
import numpy as np
from mathutils import Euler
from skimage.measure import marching_cubes

import pbgo3d as kit

# The fineness of a shape: the distance between two points of its grid.
STEP = 0.012


class Grid:
    """The points of a box, from `lo` to `hi`, on which a shape is worked out."""

    def __init__(self, lo, hi, step=STEP):
        self.lo = np.array(lo, float)
        self.step = step
        ax = [np.arange(a, b + step, step, dtype="f4") for a, b in zip(lo, hi)]
        self.x, self.y, self.z = np.meshgrid(*ax, indexing="ij", sparse=True)


def _local(g, c, rot):
    """The points of the grid seen from `c`, turned by `rot` degrees."""
    x, y, z = g.x - c[0], g.y - c[1], g.z - c[2]
    if rot is None:
        return x, y, z
    turn = np.array(Euler([math.radians(a) for a in rot]).to_matrix().transposed())
    return [turn[i][0] * x + turn[i][1] * y + turn[i][2] * z for i in range(3)]


def ellipsoid(g, c, r, rot=None):
    """An egg of centre `c` and radii `r`."""
    x, y, z = _local(g, c, rot)
    k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
    k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-05)


def box(g, c, h, r=0.02, rot=None):
    """A box of centre `c` and half sizes `h`, its edges rounded by `r`."""
    x, y, z = _local(g, c, rot)
    out_by = [np.abs(v) - (b - r) for v, b in zip((x, y, z), h)]
    out = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in out_by))
    ins = np.minimum(np.maximum(np.maximum(out_by[0], out_by[1]), out_by[2]), 0)
    return out + ins - r


def capsule(g, a, b, ra, rb=None):
    """A rod from `a` to `b`, as thick as `ra` at one end and `rb` at the other."""
    rb = ra if rb is None else rb
    a, b = (np.array(a, float), np.array(b, float))
    d = b - a
    px, py, pz = (g.x - a[0], g.y - a[1], g.z - a[2])
    h = np.clip((px * d[0] + py * d[1] + pz * d[2]) / (d @ d), 0, 1)
    return np.sqrt((px - d[0] * h) ** 2 + (py - d[1] * h) ** 2 + (pz - d[2] * h) ** 2) - (ra + (rb - ra) * h)


def join(a, b, k=0.0):
    """Both shapes, melted into each other over `k`."""
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def meet(a, b, k=0.0):
    """What the two shapes share, with an edge as soft as `k`."""
    return -join(-a, -b, k)


def carve(a, b, k=0.0):
    """The first shape without the second, with an edge as soft as `k`."""
    return -join(-a, b, k)


def chain(g, pts, rs):
    """Rods from point to point, each point with its own thickness."""
    d = None
    for a, b, ra, rb in zip(pts, pts[1:], rs, rs[1:]):
        c = capsule(g, a, b, ra, rb)
        d = c if d is None else np.minimum(d, c)
    return d


def solid(name, g, d, mat):
    """The object whose surface is where the distance `d` is zero."""
    d = np.broadcast_to(d, (g.x.shape[0], g.y.shape[1], g.z.shape[2])).astype("f4")
    d = np.pad(d, 1, constant_values=0.05)
    v, f, _, _ = marching_cubes(d, 0)
    v = (v - 1) * g.step + g.lo
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v))
    me.vertices.foreach_set("co", v.astype("f4").ravel())
    f = f.astype("i4")
    me.loops.add(f.size)
    me.loops.foreach_set("vertex_index", f.ravel())
    me.polygons.add(len(f))
    me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype="i4"))
    me.polygons.foreach_set("loop_total", np.full(len(f), 3, dtype="i4"))
    me.materials.append(mat)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.update()
    o = kit._link(name, me)
    m = o.modifiers.new("s", "SMOOTH")
    m.factor = 0.5
    m.iterations = 6
    return o
