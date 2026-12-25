"""The default avatars of the platform: 8 characters of games, each one in its world.

    python avatars.py <folder> [<size> <samples> [<name>...]]

Each is a square picture with nothing transparent, read at 24 to 80 pixels in a circle: the face fills most of it, the world behind
stays simple, and no piece of a game (a die, a coin, a card) is in it.
"""

import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

import pbgo3d as kit
from shapes import STEP, Grid, box, capsule, carve, chain, ellipsoid, join, meet, solid

# Matters and small pieces


def curve(p, n):
    """`n` points of a smooth line through the points `p`."""
    p = [Vector(v) for v in p]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    o = []
    for i in range(n):
        t = i / (n - 1) * (len(p) - 3)
        k = min(int(t), len(p) - 4)
        t -= k
        a, b, c, d = p[k : k + 4]
        o.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
    return o


def satin(n, c, r=0.42, m=0.0, sss=0.12, coat=0.0):
    """The one matter of the avatars: a plain colour, soft and a little translucent. The name keeps it single."""
    x = bpy.data.materials.get(n)
    if x:
        return x
    x = kit._principled(n, c, r, m, coat)
    s = x.node_tree.nodes["Principled BSDF"].inputs
    s["Coat Roughness"].default_value = 0.25
    if sss and (not m):
        s["Subsurface Weight"].default_value = sss
        s["Subsurface Radius"].default_value = (1, 0.55, 0.4)
        s["Subsurface Scale"].default_value = 0.12
    return x


def gold():
    return satin("gold", "#f2bd58", 0.36, 0.75)


def ink():
    return satin("ink", "#14141c", 0.28, 0, 0, 0.3)


def glow(n, c, s=2.2):
    """A colour that shines by itself."""
    m = satin(n, c, 0.5, 0, 0)
    i = m.node_tree.nodes["Principled BSDF"].inputs
    i["Emission Color"].default_value = kit._linear(c)
    i["Emission Strength"].default_value = s
    return m


def ball(r, at, m, s=(1, 1, 1), sub=5):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=sub, location=at)
    o = bpy.context.object
    o.scale = s
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def tube(name, pts, r, mat, closed=False):
    return kit._tube(name, pts, r, mat, closed)


def hoop(g, r, z, h, t, c=(0, 0), k=0.03):
    """A band round the vertical axis: a collar, a scarf, a ring."""
    return meet(np.abs(np.sqrt((g.x - c[0]) ** 2 + (g.y - c[1]) ** 2) - r) - t, np.abs(g.z - z) - h, k)


def star(at, r, m, turn=(90, 0, 0), thick=0.05):
    """A flat star of 5 points."""
    k = [
        (math.sin(i * math.pi / 5) * (r if i % 2 == 0 else r * 0.46), math.cos(i * math.pi / 5) * (r if i % 2 == 0 else r * 0.46))
        for i in range(10)
    ]
    o = kit._flat("star", [k], m, thick, 0.012)
    o.location = at
    o.rotation_euler = [math.radians(a) for a in turn]
    return o


def bust(w=0.62, z=-1.32, h=0.62, neck=0.3):
    """The shoulders of a character, with the grid they are on, for what is worn over them."""
    g = Grid((-1.25, -0.75, -2.1), (1.25, 0.85, -0.45), 0.016)
    d = ellipsoid(g, (0, 0.05, z - 0.1), (w, 0.44, h))
    for s in (-1, 1):
        d = join(d, ellipsoid(g, (s * (w - 0.1), 0.05, z - 0.22), (0.27, 0.29, 0.36)), 0.16)
    d = join(d, capsule(g, (0, 0.05, -1.0), (0, 0.05, -0.5), neck), 0.2)
    return (g, d)


def eyes(parts, x, y, z, r=0.062, tall=1.35):
    for s in (-1, 1):
        parts.append(ball(r, (s * x, y, z), ink(), (1, 0.5, tall)))
        parts.append(ball(r * 0.28, (s * x + 0.018, y - 0.035, z + 0.035), satin("spark", "#ffffff", 0.4, 0, 0)))


def brows(parts, m, x0, x1, y, z, w=0.034, rise=0.035, tilt=0, inner=0):
    for s in (-1, 1):
        g = Grid((-0.6, -0.9, z - 0.3), (0.6, -0.1, z + 0.3), STEP)
        parts.append(
            solid(
                "brow",
                g,
                chain(g, curve([(s * x0, y, z + inner), (s * (x0 + x1) / 2, y + 0.02, z + rise), (s * x1, y + 0.1, z + tilt)], 8), [w] * 8),
                m,
            )
        )


def ears(g, x, z, tx, tz, r, k=0.1):
    d = None
    for s in (-1, 1):
        c = capsule(g, (s * x, 0.04, z), (s * tx, 0.06, tz), r, 0.045)
        d = c if d is None else np.minimum(d, c)
    return d


def raise_parts(parts, by):
    for p in parts:
        p.location.z += by


# Characters: a head at the origin, facing the camera, over a bust


def knight():
    parts = []
    steel = satin("steel", "#cdd7e6", 0.34, 0.55)
    dark = satin("void", "#141a30", 0.5)
    red = satin("red", "#e2352b", 0.45)
    blue = satin("blue", "#2553c9", 0.45)
    g = Grid((-0.85, -0.95, -0.8), (0.85, 0.85, 0.85), STEP)
    h = join(ellipsoid(g, (0, 0.02, 0.1), (0.62, 0.66, 0.62)), ellipsoid(g, (0, -0.02, -0.3), (0.5, 0.56, 0.42)), 0.28)
    keel = join(h, capsule(g, (0, -0.6, 0.02), (0, -0.56, -0.4), 0.1, 0.07), 0.22)
    slot = box(g, (0, -0.6, 0.1), (0.47, 0.5, 0.062), 0.06)
    vents = None
    for x in (-0.25, -0.125, 0.125, 0.25):
        b = capsule(g, (x, -0.9, -0.22), (x, -0.9, -0.4), 0.026)
        b = np.maximum(np.sqrt((g.x - x) ** 2 + np.maximum(np.abs(g.z + 0.31) - 0.085, 0) ** 2) - 0.026, g.y + 0.1)
        vents = b if vents is None else np.minimum(vents, b)
    shell = carve(carve(keel, meet(slot, g.y + 0.05), 0.03), vents, 0.02)
    shell = carve(shell, h + 0.13, 0.02)
    parts.append(solid("helm", g, shell, steel))
    parts.append(solid("void", g, h + 0.1, dark))
    parts.append(
        solid("band", g, meet(np.abs(keel - 0.012) - 0.034, np.abs(g.z - 0.285 - 0.1 * np.abs(g.x) - 0.03 * g.y) - 0.042, 0.03), gold())
    )
    parts.append(solid("comb", g, meet(meet(np.abs(h - 0.03) - 0.045, np.abs(g.x) - 0.05, 0.04), -(g.z - 0.33), 0.03), gold()))
    parts.append(solid("hem", g, meet(np.abs(h - 0.012) - 0.036, np.abs(g.z + 0.6) - 0.045, 0.03), gold()))
    for s in (-1, 1):
        parts.append(ball(0.105, (s * 0.6, 0.04, 0.09), gold(), (0.55, 1, 1)))
    g = Grid((-0.55, -0.5, 0.55), (0.55, 1.25, 1.65), 0.014)
    d = None
    for x, b, e in ((0, 1.0, 1.0), (-0.13, 0.9, 0.86), (0.13, 0.9, 0.86)):
        pts = curve(
            [
                (x * 0.2, 0.02, 0.74),
                (x * 0.8, 0.06, 1.1),
                (x * 1.3, 0.38, 1.22 * b + 0.12),
                (x * 1.5, 0.76 * e + 0.04, 1.04 * b),
                (x * 1.5, 0.9 * e + 0.05, 0.62),
            ],
            46,
        )
        c = chain(g, pts, [0.07 + 0.11 * math.sin(math.pi * min(1, (i + 2) / 50)) ** 0.75 for i in range(46)])
        d = c if d is None else join(d, c, 0.05)
    parts.append(solid("plume", g, d, red))
    parts.append(ball(0.13, (0, 0.03, 0.74), gold(), (1, 1, 0.7)))
    n0 = len(parts)
    g, d = bust(0.66)
    parts.append(solid("body", g, d, blue))
    parts.append(solid("gorget", g, hoop(g, 0.44, -0.8, 0.085, 0.055, (0, 0.03), 0.05), steel))
    for s in (-1, 1):
        c = (s * 0.66, 0.05, -1.3)
        e = ellipsoid(g, c, (0.37, 0.4, 0.34))
        parts.append(solid("pad", g, meet(e, -(g.z - c[2] + 0.02), 0.05), steel))
        parts.append(solid("rim", g, meet(np.abs(e - 0.005) - 0.034, np.abs(g.z - c[2]) - 0.04, 0.03), gold()))
    parts.append(ball(0.075, (0, -0.405, -1.22), gold(), (1, 0.5, 1)))
    raise_parts(parts[n0:], 0.13)
    return parts


def astronaut():
    parts = []
    white = satin("white", "#f4f2f0", 0.4, 0, 0.18)
    red = satin("red", "#e2352b", 0.42)
    blue = satin("blue", "#2553c9", 0.42)
    g = Grid((-0.95, -0.95, -0.85), (0.95, 0.95, 0.95), STEP)
    sh = ellipsoid(g, (0, 0.03, 0.04), (0.74, 0.72, 0.72))
    op = ellipsoid(g, (0, -0.6, 0.02), (0.53, 0.46, 0.42))
    parts.append(solid("shell", g, carve(sh, op, 0.06), white))
    vis = satin("visor", "#14235c", 0.1, 0, 0, 0.6)
    n, l = (vis.node_tree.nodes, vis.node_tree.links)
    c = n.new("ShaderNodeTexCoord")
    sp = n.new("ShaderNodeSeparateXYZ")
    mr = n.new("ShaderNodeMapRange")
    mx = n.new("ShaderNodeValToRGB")
    l.new(c.outputs["Object"], sp.inputs[0])
    l.new(sp.outputs[2], mr.inputs[0])
    mr.inputs[1].default_value = -0.42
    mr.inputs[2].default_value = 0.45
    l.new(mr.outputs[0], mx.inputs[0])
    e = mx.color_ramp.elements
    e.new(0.5)
    for k, (p, cc) in zip(e, ((0, "#ff8a4a"), (0.42, "#7a2f8a"), (1, "#0d1746"))):
        k.position = p
        k.color = kit._linear(cc)
    l.new(mx.outputs[0], n["Principled BSDF"].inputs["Base Color"])
    parts.append(solid("visor", g, meet(ellipsoid(g, (0, 0.02, 0.03), (0.66, 0.66, 0.64)), op - 0.05, 0.04), vis))
    parts.append(solid("rim", g, meet(np.abs(sh) - 0.045, np.abs(op - 0.045) - 0.035, 0.035), gold()))
    parts.append(solid("stripe", g, carve(meet(meet(np.abs(sh) - 0.022, np.abs(g.x) - 0.085, 0.03), -(g.z - 0.2)), op - 0.14, 0.02), red))
    for s in (-1, 1):
        for r, w, m in ((0.21, 0.74, red), (0.11, 0.8, white)):
            k = Grid((s * 0.75 - 0.25, -0.3, -0.3), (s * 0.75 + 0.25, 0.36, 0.3))
            parts.append(solid("ear", k, meet(np.sqrt((k.y - 0.04) ** 2 + k.z**2) - r, np.abs(k.x - s * (w - 0.1)) - 0.1, 0.06), m))
    n0 = len(parts)
    g, d = bust(0.74, -1.36, 0.62, 0.4)
    parts.append(solid("body", g, d, white))
    parts.append(solid("ring", g, hoop(g, 0.47, -0.8, 0.075, 0.075, (0, 0.04), 0.07), blue))
    for s in (-1, 1):
        e = ellipsoid(g, (s * 0.64, 0.05, -1.58), (0.3, 0.32, 0.41))
        parts.append(solid("band", g, meet(np.abs(e + 0.01) - 0.03, np.abs(g.z + 1.62) - 0.05, 0.03), red))
    parts.append(solid("panel", g, box(g, (0, -0.44, -1.42), (0.25, 0.1, 0.14), 0.08, (-10, 0, 0)), blue))
    for x, c in ((-0.12, red), (0, gold()), (0.12, white)):
        parts.append(ball(0.042, (x, -0.545, -1.4), c))
    raise_parts(parts[n0:], 0.17)
    return parts


def pirate():
    parts = []
    skin = satin("skin", "#f0b48c", 0.48, 0, 0.3)
    navy = satin("navy", "#1c2550", 0.5)
    ivory = satin("ivory", "#fbf1dc", 0.45)
    red = satin("red", "#dd3529", 0.46)
    hair = satin("hair", "#5a2f1d", 0.5, 0, 0.1)
    black = satin("ink", "#14141c", 0.28, 0, 0, 0.3)
    g = Grid((-0.85, -0.95, -0.8), (0.85, 0.8, 0.8), STEP)
    h = join(ellipsoid(g, (0, 0.03, 0.08), (0.56, 0.57, 0.58)), ellipsoid(g, (0, -0.02, -0.22), (0.52, 0.53, 0.42)), 0.25)
    for s in (-1, 1):
        h = join(h, ellipsoid(g, (s * 0.57, 0.05, -0.04), (0.075, 0.11, 0.13)), 0.05)
    h = join(h, ellipsoid(g, (0, -0.6, -0.07), (0.115, 0.13, 0.1)), 0.05)
    parts.append(solid("head", g, h, skin))
    b = join(ellipsoid(g, (0, -0.1, -0.42), (0.52, 0.5, 0.33)), ellipsoid(g, (0, -0.3, -0.6), (0.34, 0.3, 0.27)), 0.2)
    for s in (-1, 1):
        b = join(b, ellipsoid(g, (s * 0.5, 0.0, -0.18), (0.09, 0.17, 0.24)), 0.1)
    b = carve(b, ellipsoid(g, (0, -0.6, 0.0), (0.36, 0.36, 0.21)), 0.1)
    parts.append(solid("beard", g, b, hair))
    mu = None
    for s in (-1, 1):
        p = curve([(s * 0.03, -0.62, -0.205), (s * 0.17, -0.62, -0.225), (s * 0.32, -0.55, -0.215), (s * 0.44, -0.44, -0.12)], 14)
        c = chain(g, p, [0.06 + 0.028 * math.sin(math.pi * i / 11) if i < 11 else 0.05 - 0.012 * (i - 10) for i in range(14)])
        mu = c if mu is None else np.minimum(mu, c)
    parts.append(solid("mous", g, mu, satin("hair2", "#6d3a24", 0.5, 0, 0.1)))
    parts.append(ball(0.062, (-0.205, -0.535, 0.075), black, (1, 0.5, 1.35)))
    parts.append(ball(0.017, (-0.19, -0.572, 0.108), ivory))
    for s in (-1, 1):
        parts.append(
            solid(
                "brow",
                g,
                chain(g, curve([(s * 0.1, -0.565, 0.205), (s * 0.21, -0.545, 0.245), (s * 0.32, -0.475, 0.225)], 8), [0.034] * 8),
                hair,
            )
        )
    base = join(ellipsoid(g, (0, 0.03, 0.08), (0.56, 0.57, 0.58)), ellipsoid(g, (0, -0.02, -0.22), (0.52, 0.53, 0.42)), 0.25)
    pt = np.sqrt(((g.x - 0.215) / 0.145) ** 2 + ((g.z - 0.075) / 0.15) ** 2) * 0.14 - 0.14
    parts.append(solid("patch", g, meet(np.abs(base - 0.03) - 0.035, meet(pt, g.y + 0.1), 0.035), black))
    parts.append(solid("strap", g, meet(np.abs(base - 0.004) - 0.018, np.abs(g.z - 0.17 - 0.42 * (g.x - 0.215)) - 0.022, 0.014), black))
    parts.append(solid("scarf", g, meet(ellipsoid(g, (0, 0.03, 0.1), (0.595, 0.605, 0.6)), -(g.z - 0.3), 0.05), red))
    k = np.linspace(0, 2 * math.pi, 28, endpoint=False)
    parts.append(tube("ear", [(-0.63, 0.04 + 0.075 * math.sin(a), -0.215 + 0.075 * math.cos(a)) for a in k], 0.02, gold(), True))

    def brim(t, th):
        c = (0.5 + 0.5 * math.cos(3 * (th + math.pi / 2))) ** 1.3
        R = 0.54 + (0.42 + 0.26 * c) * t * (1 - 0.55 * (1 - c) * t**0.8)
        return Vector((R * math.cos(th), 0.03 + R * math.sin(th), 0.42 + (0.5 - 0.33 * c) * t ** (1.5 - 0.4 * c)))

    n, rows = 160, 24
    me = bpy.data.meshes.new("b")
    me.from_pydata(
        [brim(j / rows, 2 * math.pi * i / n) for j in range(rows + 1) for i in range(n)],
        [],
        [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows) for i in range(n)],
    )
    me.materials.append(navy)
    o = kit._link("brim", me)
    for p in me.polygons:
        p.use_smooth = True
    w = o.modifiers.new("t", "SOLIDIFY")
    w.thickness = 0.075
    w.offset = 0
    parts.append(o)
    parts.append(tube("edge", [brim(1, 2 * math.pi * i / n) for i in range(n)], 0.052, gold(), True))
    g = Grid((-0.7, -0.7, 0.3), (0.7, 0.75, 1.1), 0.014)
    parts.append(solid("crown", g, meet(ellipsoid(g, (0, 0.03, 0.42), (0.56, 0.57, 0.5)), -(g.z - 0.36), 0.03), navy))
    n0 = len(parts)
    g, d = bust(0.72, -1.34, 0.6, 0.36)
    parts.append(solid("body", g, d, red))
    v = np.abs(g.x) - (0.03 + 0.3 * np.maximum(g.z + 1.75, 0))
    parts.append(solid("shirt", g, meet(np.abs(d - 0.004) - 0.03, meet(v, g.y + 0.05), 0.03), ivory))
    for s in (-1, 1):
        parts.append(
            tube(
                "lapel",
                curve(
                    [
                        (s * 0.36, -0.2, -0.8),
                        (s * 0.29, -0.375, -1.0),
                        (s * 0.19, -0.455, -1.25),
                        (s * 0.09, -0.475, -1.55),
                        (s * 0.05, -0.46, -1.8),
                    ],
                    20,
                ),
                0.04,
                gold(),
            )
        )
    parts.append(ball(0.13, (0, -0.4, -0.94), ivory, (1.25, 0.8, 0.9)))
    raise_parts(parts[n0:], 0.07)
    return parts


def fox():
    parts = []
    orange = satin("orange", "#e8692a", 0.5, 0, 0.15)
    white = satin("cream", "#fff3e2", 0.55)
    dark = satin("sock", "#2a1a1c", 0.5)
    g = Grid((-0.95, -1.15, -0.75), (0.95, 0.75, 1.1), STEP)
    h = ellipsoid(g, (0, 0.03, 0.04), (0.6, 0.55, 0.52))
    for s in (-1, 1):
        h = join(h, ellipsoid(g, (s * 0.38, -0.04, -0.2), (0.34, 0.36, 0.27)), 0.16)
    h = join(h, capsule(g, (0, -0.42, -0.16), (0, -0.82, -0.17), 0.22, 0.115), 0.16)
    full = join(h, np.maximum(ears(g, 0.36, 0.36, 0.5, 0.9, 0.22), np.abs(g.y - 0.04) - 0.13), 0.09)
    parts.append(solid("head", g, full, orange))
    mask = None
    for s in (-1, 1):
        c = ellipsoid(g, (s * 0.4, -0.4, -0.33), (0.4, 0.62, 0.235))
        mask = c if mask is None else join(mask, c, 0.05)
    mask = join(mask, ellipsoid(g, (0, -0.8, -0.29), (0.24, 0.4, 0.15)), 0.08)
    parts.append(solid("mask", g, meet(np.abs(h - 0.006) - 0.03, meet(mask, g.y - 0.05, 0.05), 0.03), white))
    for s in (-1, 1):
        parts.append(
            solid(
                "inner",
                g,
                meet(capsule(g, (s * 0.375, -0.07, 0.42), (s * 0.485, -0.05, 0.78), 0.125, 0.025), np.abs(g.y + 0.09) - 0.045, 0.03),
                dark,
            )
        )
    parts.append(ball(0.085, (0, -0.945, -0.115), ink(), (1.15, 0.8, 0.85)))
    eyes(parts, 0.235, -0.525, 0.075, 0.066)
    n0 = len(parts)
    g, d = bust(0.64, -1.36, 0.62, 0.3)
    parts.append(solid("body", g, d, orange))
    parts.append(solid("chest", g, meet(np.abs(d - 0.004) - 0.03, ellipsoid(g, (0, -0.5, -1.42), (0.3, 0.5, 0.52)), 0.03), white))
    parts.append(solid("scarf", g, hoop(g, 0.37, -0.72, 0.1, 0.1, (0, 0.03), 0.09), satin("red", "#e2352b", 0.5)))
    parts.append(solid("end", g, box(g, (0.24, -0.44, -1.0), (0.11, 0.06, 0.24), 0.05, (-8, -10, 0)), satin("red", "#e2352b", 0.5)))
    parts.append(solid("hem", g, box(g, (0.275, -0.475, -1.17), (0.118, 0.066, 0.03), 0.025, (-8, -10, 0)), gold()))
    raise_parts(parts[n0:], 0.12)
    return parts


def wizard():
    parts = []
    skin = satin("skin", "#eeb48f", 0.48, 0, 0.3)
    wb = satin("beard", "#f1f0f4", 0.5, 0, 0.2)
    blue = satin("robe", "#3a3fc4", 0.5)
    hat = satin("hat", "#2c2fa8", 0.5)
    g = Grid((-0.8, -0.95, -1.45), (0.8, 0.75, 0.75), 0.014)
    h = join(ellipsoid(g, (0, 0.03, 0.06), (0.54, 0.55, 0.54)), ellipsoid(g, (0, -0.02, -0.2), (0.5, 0.51, 0.4)), 0.25)
    for s in (-1, 1):
        h = join(h, ellipsoid(g, (s * 0.55, 0.05, -0.04), (0.075, 0.11, 0.13)), 0.05)
    h = join(h, ellipsoid(g, (0, -0.61, -0.06), (0.125, 0.16, 0.11)), 0.05)
    parts.append(solid("head", g, h, skin))
    b = join(ellipsoid(g, (0, -0.12, -0.42), (0.52, 0.5, 0.34)), capsule(g, (0, -0.34, -0.6), (0.06, -0.5, -1.28), 0.35, 0.07), 0.18)
    for s in (-1, 1):
        b = join(b, ellipsoid(g, (s * 0.49, 0.0, -0.14), (0.1, 0.18, 0.26)), 0.1)
    b = carve(b, ellipsoid(g, (0, -0.6, 0.02), (0.36, 0.36, 0.21)), 0.1)
    parts.append(solid("beard", g, b, wb))
    mu = None
    for s in (-1, 1):
        p = curve([(s * 0.03, -0.645, -0.2), (s * 0.18, -0.65, -0.235), (s * 0.34, -0.58, -0.27), (s * 0.45, -0.5, -0.42)], 14)
        c = chain(g, p, [0.066 + 0.03 * math.sin(math.pi * i / 11) if i < 11 else 0.055 - 0.012 * (i - 10) for i in range(14)])
        mu = c if mu is None else np.minimum(mu, c)
    parts.append(solid("mous", g, mu, satin("beard2", "#ffffff", 0.5, 0, 0.2)))
    eyes(parts, 0.205, -0.53, 0.065)
    brows(parts, wb, 0.09, 0.34, -0.575, 0.205, 0.05, 0.045)
    g = Grid((-1.0, -1.0, 0.15), (1.0, 1.0, 1.75), 0.015)
    r = np.sqrt(g.x**2 + (g.y - 0.02) ** 2)
    parts.append(solid("brim", g, meet(r - 0.86, np.abs(g.z - 0.33 - 0.1 * (g.x**2 - g.y**2) * 0.8) - 0.035, 0.05), hat))
    p = curve([(0, 0.03, 0.36), (0, 0.05, 0.75), (0.04, 0.1, 1.12), (0.2, 0.13, 1.4), (0.46, 0.12, 1.46)], 40)
    parts.append(solid("cone", g, meet(chain(g, p, [0.56 * (1 - i / 39) ** 0.85 + 0.05 for i in range(40)]), -(g.z - 0.33), 0.03), hat))
    parts.append(solid("band", g, meet(np.abs(r - 0.575) - 0.04, np.abs(g.z - 0.42) - 0.055, 0.03), gold()))
    for x, y, z, s, t in (
        (-0.18, -0.455, 0.72, 0.1, (74, 0, -10)),
        (0.17, -0.36, 0.93, 0.075, (70, 14, 18)),
        (-0.05, -0.25, 1.14, 0.055, (66, 0, -6)),
    ):
        parts.append(star((x, y, z), s, gold(), t, 0.03))
    n0 = len(parts)
    g, d = bust(0.7, -1.36, 0.62, 0.34)
    parts.append(solid("body", g, d, blue))
    for s in (-1, 1):
        parts.append(
            tube(
                "hem",
                curve([(s * 0.4, -0.18, -0.8), (s * 0.33, -0.36, -1.0), (s * 0.24, -0.44, -1.25), (s * 0.2, -0.46, -1.8)], 16),
                0.036,
                gold(),
            )
        )
    raise_parts(parts[n0:], 0.07)
    return parts


def queen():
    parts = []
    skin = satin("skinq", "#9c5a3a", 0.46, 0, 0.25)
    hair = satin("hairq", "#1d1420", 0.45, 0, 0)
    gr = satin("dress", "#c4232b", 0.48)
    vel = satin("velvet", "#8f1420", 0.6)
    g = Grid((-1.0, -0.95, -0.8), (1.0, 0.95, 0.85), 0.0135)
    h = join(ellipsoid(g, (0, 0.03, 0.06), (0.52, 0.54, 0.55)), ellipsoid(g, (0, -0.04, -0.24), (0.42, 0.47, 0.38)), 0.25)
    for s in (-1, 1):
        h = join(h, ellipsoid(g, (s * 0.52, 0.05, -0.06), (0.06, 0.1, 0.12)), 0.04)
    h = join(h, ellipsoid(g, (0, -0.575, -0.09), (0.075, 0.09, 0.075)), 0.05)
    parts.append(solid("head", g, h, skin))
    c = ellipsoid(g, (0, 0.09, 0.14), (0.585, 0.565, 0.565))
    c = carve(c, ellipsoid(g, (0, -0.62, -0.06), (0.44, 0.5, 0.47)), 0.06)
    for s in (-1, 1):
        c = join(c, ellipsoid(g, (s * 0.66, 0.12, 0.0), (0.27, 0.27, 0.3)), 0.05)
    parts.append(solid("hair", g, c, hair))
    eyes(parts, 0.195, -0.515, 0.035, 0.06)
    brows(parts, hair, 0.1, 0.31, -0.545, 0.165, 0.024, 0.045, -0.012, 0.022)
    lp = None
    for a, b, r in (
        ((-0.125, -0.485, -0.285), (0, -0.535, -0.315), 0.03),
        ((0, -0.535, -0.315), (0.125, -0.485, -0.285), 0.03),
        ((-0.055, -0.525, -0.345), (0.055, -0.525, -0.345), 0.034),
    ):
        k = capsule(g, a, b, r)
        lp = k if lp is None else join(lp, k, 0.02)
    parts.append(solid("lips", g, lp, satin("lip", "#d92f3a", 0.35)))
    for s in (-1, 1):
        parts.append(ball(0.062, (s * 0.545, -0.09, -0.27), gold(), (1, 1, 1.3)))
    g = Grid((-0.7, -0.7, 0.35), (0.7, 0.75, 1.25), 0.012)
    x, y = (g.x, g.y - 0.06)
    r = np.sqrt(x**2 + y**2)
    an = np.arctan2(y, x)
    top = 0.66 + 0.24 * np.maximum(0, np.cos(6 * (an + math.pi / 2))) ** 1.3
    R = 0.44 + 0.1 * (g.z - 0.45)
    parts.append(solid("crown", g, meet(np.abs(r - R) - 0.036, meet(-(g.z - 0.47), (g.z - top) * 0.6, 0.02), 0.03), gold()))
    parts.append(solid("foot", g, meet(np.abs(r - 0.455) - 0.055, np.abs(g.z - 0.5) - 0.05, 0.04), gold()))
    parts.append(solid("cap", g, ellipsoid(g, (0, 0.06, 0.56), (0.42, 0.42, 0.3)), vel))
    for i in range(6):
        a = -math.pi / 2 + i * math.pi / 3
        parts.append(ball(0.062, (0.49 * math.cos(a), 0.06 + 0.49 * math.sin(a), 0.955), satin("pearl", "#fbf6ee", 0.3, 0, 0.1)))
        parts.append(
            ball(
                0.055,
                (0.505 * math.cos(a), 0.06 + 0.505 * math.sin(a), 0.645),
                satin("gem" + str(i % 2), ("#1f4fc0", "#e2352b")[i % 2], 0.2, 0, 0),
                (1, 1, 1.25),
            )
        )
    n0 = len(parts)
    g, d = bust(0.66, -1.36, 0.62, 0.22)
    parts.append(solid("body", g, d, gr))
    parts.append(solid("neck", g, capsule(g, (0, 0.05, -1.2), (0, 0.05, -0.5), 0.21), skin))
    parts.append(solid("fur", g, hoop(g, 0.4, -1.0, 0.12, 0.13, (0, 0.02), 0.11), satin("fur", "#fbf6ee", 0.6, 0, 0.2)))
    for i in range(9):
        a = -math.pi / 2 + (i - 4) * 0.42
        parts.append(ball(0.024, (0.505 * math.cos(a), 0.02 + 0.505 * math.sin(a), -0.955 + 0.05 * (i % 2)), ink(), (1, 0.7, 1.6), 3))
    parts.append(ball(0.1, (0, -0.545, -1.1), gold(), (1, 0.5, 1)))
    parts.append(ball(0.06, (0, -0.59, -1.1), satin("gem0", "#1f4fc0", 0.2, 0, 0), (1, 0.5, 1)))
    raise_parts(parts[n0:], 0.2)
    return parts


def samurai():
    parts = []
    skin = satin("skins", "#e9b48d", 0.48, 0, 0.3)
    navy = satin("lacq", "#1a2246", 0.36, 0, 0, 0.15)
    red = satin("red", "#d8291f", 0.42)
    dark = satin("void", "#160d14", 0.5)
    g = Grid((-1.15, -0.95, -0.85), (1.15, 1.05, 1.0), 0.015)
    h = join(ellipsoid(g, (0, 0.03, 0.06), (0.52, 0.53, 0.54)), ellipsoid(g, (0, -0.03, -0.22), (0.46, 0.49, 0.4)), 0.25)
    parts.append(solid("head", g, h, skin))
    eyes(parts, 0.2, -0.515, 0.055, 0.058, 1.15)
    brows(parts, ink(), 0.08, 0.33, -0.545, 0.165, 0.034, 0.005, 0.075)
    m = meet(np.abs(h - 0.03) - 0.04, meet(g.z + 0.085 + 0.06 * np.cos(g.x * 7), g.y - 0.1, 0.04), 0.03)
    m = join(m, ellipsoid(g, (0, -0.6, -0.1), (0.105, 0.11, 0.1)), 0.05)
    m = carve(m, box(g, (0, -0.6, -0.375), (0.17, 0.3, 0.035), 0.03), 0.02)
    parts.append(solid("mask", g, m, red))
    parts.append(solid("mouth", g, meet(h - 0.02, g.z + 0.12), dark))
    for s in (-1, 1):
        p = curve([(s * 0.05, -0.625, -0.235), (s * 0.18, -0.62, -0.255), (s * 0.33, -0.55, -0.3)], 10)
        parts.append(solid("mous", g, chain(g, p, [0.036 - 0.0025 * i for i in range(10)]), satin("ivory", "#fbf1dc", 0.45)))
    dome = ellipsoid(g, (0, 0.06, 0.22), (0.64, 0.66, 0.6))
    an = np.arctan2(g.y - 0.06, g.x)
    dome = dome - 0.012 * np.cos(12 * an) * np.clip((0.75 - g.z) * 3, 0, 1)
    parts.append(solid("dome", g, meet(carve(dome, ellipsoid(g, (0, 0.02, 0.05), (0.55, 0.56, 0.55))), -(g.z - 0.24), 0.03), navy))
    parts.append(
        solid("rim", g, meet(np.abs(ellipsoid(g, (0, 0.06, 0.22), (0.655, 0.675, 0.6))) - 0.035, np.abs(g.z - 0.255) - 0.045, 0.03), gold())
    )
    parts.append(ball(0.1, (0, 0.06, 0.83), gold(), (1, 1, 0.75)))
    r = np.sqrt(g.x**2 + (g.y - 0.06) ** 2)
    for i, (z, R) in enumerate(((0.1, 0.68), (-0.08, 0.77), (-0.26, 0.86))):
        c = meet(np.abs(r - R + 0.25 * (g.z - z)) - 0.035, np.abs(g.z - z) - 0.1, 0.04)
        c = meet(c, -(g.y + 0.3 - 0.05 * i), 0.04)
        parts.append(solid("neckg", g, c, navy))
        parts.append(
            solid(
                "lace",
                g,
                meet(
                    meet(np.abs(r - R + 0.25 * (g.z - z) - 0.006) - 0.04, np.abs(g.z - z + 0.085) - 0.026, 0.02),
                    -(g.y + 0.3 - 0.05 * i),
                    0.03,
                ),
                red,
            )
        )
    g = Grid((-0.95, -1.0, 0.2), (0.95, -0.4, 1.35), 0.012)
    x, z = (g.x, g.z - 0.92)
    cr = carve(np.sqrt(x**2 + z**2) - 0.6, np.sqrt(x**2 + (z - 0.2) ** 2) - 0.56)
    parts.append(solid("horns", g, meet(cr, np.abs(g.y + 0.7 - 0.25 * (g.z - 0.35)) - 0.028, 0.03), gold()))
    parts.append(solid("disc", g, meet(np.sqrt(x**2 + (g.z - 0.42) ** 2) - 0.115, np.abs(g.y + 0.7) - 0.05, 0.03), red))
    n0 = len(parts)
    g, d = bust(0.62, -1.36, 0.62, 0.3)
    parts.append(solid("body", g, d, navy))
    for i, z in enumerate((-1.1, -1.36, -1.62)):
        parts.append(solid("row", g, meet(np.abs(d - 0.006) - 0.034, np.abs(g.z - z) - 0.035, 0.02), (red, gold(), red)[i]))
    for s in (-1, 1):
        for i in range(3):
            parts.append(
                solid(
                    "pad",
                    g,
                    box(g, (s * (0.72 + 0.07 * i), 0.03, -1.05 - 0.22 * i), (0.25, 0.3, 0.125), 0.06, (0, s * 24, 0)),
                    (red, navy, red)[i],
                )
            )
    raise_parts(parts[n0:], 0.17)
    return parts


def cat():
    parts = []
    white = satin("fur", "#fbf7f0", 0.5, 0, 0.25)
    pink = satin("pink", "#f08f8c", 0.5)
    red = satin("red", "#dd2a22", 0.45)
    g = Grid((-0.95, -1.0, -0.75), (0.95, 0.75, 1.0), STEP)
    h = join(ellipsoid(g, (0, 0.03, 0.02), (0.68, 0.58, 0.55)), ellipsoid(g, (0, -0.1, -0.18), (0.6, 0.52, 0.36)), 0.2)
    for s in (-1, 1):
        h = join(h, ellipsoid(g, (s * 0.095, -0.585, -0.175), (0.135, 0.1, 0.1)), 0.04)
    h = join(h, np.maximum(ears(g, 0.4, 0.36, 0.5, 0.74, 0.21), np.abs(g.y - 0.04) - 0.13), 0.08)
    parts.append(solid("head", g, h, white))
    for s in (-1, 1):
        parts.append(
            solid(
                "inner",
                g,
                meet(capsule(g, (s * 0.41, -0.07, 0.42), (s * 0.485, -0.05, 0.64), 0.115, 0.03), np.abs(g.y + 0.09) - 0.045, 0.03),
                pink,
            )
        )
        parts.append(
            solid(
                "eye",
                g,
                chain(g, curve([(s * 0.17, -0.565, 0.045), (s * 0.265, -0.555, 0.115), (s * 0.365, -0.485, 0.045)], 10), [0.028] * 10),
                ink(),
            )
        )
        parts.append(ball(0.085, (s * 0.44, -0.45, -0.13), satin("blush", "#ffb9a8", 0.6, 0, 0.2), (1, 0.35, 0.6)))
        for a in (0, 1):
            parts.append(
                solid(
                    "whisk",
                    g,
                    chain(
                        g,
                        curve(
                            [(s * 0.42, -0.5, -0.17 - 0.09 * a), (s * 0.58, -0.46, -0.16 - 0.11 * a), (s * 0.74, -0.36, -0.13 - 0.14 * a)],
                            7,
                        ),
                        [0.013] * 7,
                    ),
                    ink(),
                )
            )
        parts.append(
            solid(
                "smile",
                g,
                chain(g, curve([(0, -0.695, -0.17), (s * 0.05, -0.7, -0.235), (s * 0.15, -0.665, -0.225)], 7), [0.016] * 7),
                ink(),
            )
        )
    parts.append(ball(0.055, (0, -0.695, -0.115), pink, (1.25, 0.7, 0.8)))
    parts.append(ball(0.16, (-0.0, -0.33, 0.47), satin("patch", "#ef9a3c", 0.5, 0, 0.2), (1, 0.55, 0.62)))
    n0 = len(parts)
    g, d = bust(0.6, -1.32, 0.62, 0.34)
    parts.append(solid("body", g, d, white))
    parts.append(solid("collar", g, hoop(g, 0.42, -0.76, 0.07, 0.07, (0, 0.03), 0.06), red))
    parts.append(ball(0.15, (0, -0.47, -0.9), gold()))
    parts.append(solid("slit", g, box(g, (0, -0.6, -0.94), (0.085, 0.06, 0.012), 0.01), ink()))
    raise_parts(parts[n0:], 0.15)
    g = Grid((0.35, -0.75, -1.5), (1.35, 0.3, 0.45), 0.013)
    parts.append(
        solid(
            "arm",
            g,
            join(
                capsule(g, (0.58, -0.1, -1.05), (0.9, -0.28, -0.35), 0.18, 0.16),
                ellipsoid(g, (0.9, -0.32, -0.12), (0.205, 0.2, 0.22)),
                0.08,
            ),
            white,
        )
    )
    for i in (-1, 0, 1):
        parts.append(ball(0.042, (0.9 + 0.085 * i, -0.515, -0.02 + 0.02 * (i == 0)), pink, (1, 0.4, 1), 4))
    parts.append(ball(0.075, (0.9, -0.505, -0.155), pink, (1.1, 0.4, 0.85), 4))
    return parts


# Worlds: what stands behind a character, from a wall of light to the hills in front


def backdrop(top, low):
    """A wall of light that goes from one tint to the other, bottom to top."""
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 9, 0), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    m = bpy.data.materials.new("back")
    m.use_nodes = True
    n, l = (m.node_tree.nodes, m.node_tree.links)
    c = n.new("ShaderNodeTexCoord")
    s = n.new("ShaderNodeSeparateXYZ")
    r = n.new("ShaderNodeMapRange")
    r.inputs[1].default_value = -2.0
    r.inputs[2].default_value = 2.4
    x = n.new("ShaderNodeMix")
    x.data_type = "RGBA"
    x.inputs[6].default_value = kit._linear(low)
    x.inputs[7].default_value = kit._linear(top)
    e = n.new("ShaderNodeEmission")
    l.new(c.outputs["Object"], s.inputs[0])
    l.new(s.outputs[1], r.inputs[0])
    l.new(r.outputs[0], x.inputs[0])
    l.new(x.outputs[2], e.inputs[0])
    l.new(e.outputs[0], n["Material Output"].inputs[0])
    o.data.materials.append(m)
    o.visible_shadow = False
    o.visible_diffuse = o.visible_glossy = False


def stars(seed, n=26, y=6.5, low=-0.2, colour="#fff3d6"):
    r = random.Random(seed)
    m = glow("starlight", colour, 1.6)
    for _ in range(n):
        ball(0.014 + 0.03 * r.random() ** 3, (r.uniform(-2.3, 2.3), y, r.uniform(low, 2.4)), m, sub=2)


def hill(y, z, c, ph=0, a=0.16, f=1.5):
    g = Grid((-3.2, -0.4, -1.8), (3.2, 0.4, 0.4), 0.035)
    d = meet(g.z - a * np.cos(g.x * f + ph), np.abs(g.y) - 0.25, 0.14)
    solid("hill", g, np.broadcast_to(d, np.broadcast_shapes(d.shape)), satin("h" + c, c, 0.6, 0, 0.2)).location = (0, y, z)


def tower(x, y, w, top, wall, roof):
    """A round tower with a pointed roof and a lit window."""
    g = Grid((-w * 1.5, -w * 1.5, -2.6), (w * 1.5, w * 1.5, 0.5 * w + 0.1), 0.022)
    r = np.sqrt(g.x**2 + g.y**2)
    d = meet(r - w, g.z, 0.05)
    d = join(d, meet(r - w * 1.22, np.abs(g.z + 0.16 * w) - 0.26 * w, 0.07), 0.04)
    o = solid("tower", g, d, wall)
    o.location = (x, y, top)
    g = Grid((-w * 1.6, -w * 1.6, -0.1), (w * 1.6, w * 1.6, 2.6 * w), 0.022)
    r = np.sqrt(g.x**2 + g.y**2)
    o = solid("roof", g, meet(r - 1.32 * w * (1 - np.clip(g.z, 0, 9) / (2.35 * w)), -(g.z - 0.02), 0.05), roof)
    o.location = (x, y, top + 0.08 * w)
    k = Grid((-0.2, -0.2, -0.3), (0.2, 0.2, 0.3), 0.012)
    o = solid(
        "win",
        k,
        meet(np.sqrt(k.x**2 + np.maximum(np.abs(k.z) - 0.09, 0) ** 2) - 0.075, np.abs(k.y) - 0.06, 0.03),
        glow("lamp", "#ffc45a", 3),
    )
    o.location = (x, y - w + 0.01, top - 0.75 * w - 0.12)


def column(x, y, z, h, r=0.17):
    m = satin("col", "#f3ecdd", 0.55, 0, 0.1)
    o = kit._lathe(
        "column",
        [
            (0.001, 0),
            (r * 1.5, 0),
            (r * 1.5, 0.1),
            (r * 1.15, 0.17),
            (r, 0.24),
            (r * 0.92, h - 0.24),
            (r * 1.15, h - 0.17),
            (r * 1.5, h - 0.1),
            (r * 1.5, h),
            (0.001, h),
        ],
        m,
        64,
    )
    o.location = (x, y, z)
    for k in (0.21, h - 0.21):
        t = [(x + r * 1.1 * math.cos(a), y + r * 1.1 * math.sin(a), z + k) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
        tube("colring", t, 0.028, gold(), True)


def crescent(at, r, turn=0):
    g = Grid((-1.1, -0.3, -1.1), (1.1, 0.3, 1.1), 0.02)
    d = carve(np.sqrt(g.x**2 + g.z**2) - 1, np.sqrt((g.x + 0.42) ** 2 + (g.z - 0.18) ** 2) - 0.8, 0.05)
    o = solid("moon", g, meet(d, np.abs(g.y) - 0.14, 0.12), glow("moon", "#ffce5c", 0.55))
    o.location = at
    o.scale = (r,) * 3
    o.rotation_euler = (0, math.radians(turn), 0)


def lantern(x, y, z, s):
    red = glow("lantern", "#d8301f", 0.35)
    ball(0.42 * s, (x, y, z), red, (1, 1, 0.86))
    for k in (-1, 1):
        o = kit._lathe("cap", [(0.001, -0.06 * s), (0.2 * s, -0.06 * s), (0.2 * s, 0.06 * s), (0.001, 0.06 * s)], gold(), 48)
        o.location = (x, y, z + k * 0.36 * s)
    for k in (-0.5, 0, 0.5):
        tube(
            "rib",
            [
                (
                    x + 0.425 * s * math.cos(math.asin(k * 0.9)) * math.cos(a),
                    y + 0.425 * s * math.cos(math.asin(k * 0.9)) * math.sin(a),
                    z + k * 0.33 * s,
                )
                for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)
            ],
            0.012 * s,
            satin("ribm", "#8f1a14", 0.5),
            True,
        )
    tube("cord", [(x, y, z + 0.4 * s), (x, y, z + 1.0), (x, y, z + 3)], 0.014, gold())
    tube("tassel", [(x, y, z - 0.4 * s), (x, y, z - 0.55 * s), (x, y, z - 0.7 * s)], 0.035 * s, gold())


def fir(x, y, z, s):
    gr = satin("fir", "#0f6b45", 0.6, 0, 0.05)
    sn = satin("snow", "#eef2fb", 0.6, 0, 0.2)
    g = Grid((-0.9, -0.9, -0.1), (0.9, 0.9, 2.1), 0.024)
    r = np.sqrt(g.x**2 + g.y**2)
    an = np.arctan2(g.y, g.x)
    d = None
    w = None
    for b, t, R in ((0.0, 0.95, 0.8), (0.5, 1.4, 0.62), (0.98, 1.95, 0.44)):
        k = np.clip((g.z - b) / (t - b), 0, 1)
        R2 = R * (1 + 0.07 * np.cos(7 * an))
        c = meet((r - R2 * (1 - k) ** 0.9) * 0.75, -(g.z - b), 0.07)
        c = meet(c, g.z - t, 0.02)
        d = c if d is None else np.minimum(d, c)
        e = meet((r - R2 * (1 - k) ** 0.9 - 0.02) * 0.75, -(g.z - b - (t - b) * (0.52 + 0.1 * np.cos(7 * an + 1.2))), 0.05)
        e = meet(e, g.z - t - 0.03, 0.02)
        w = e if w is None else np.minimum(w, e)
    for o in (solid("fir", g, d, gr), solid("firsnow", g, w, sn)):
        o.location = (x, y, z)
        o.scale = (s,) * 3


def set_knight():
    backdrop("#1a0d33", "#b8322f")
    stars(3)
    a = satin("t1", "#a8343a", 0.6)
    b = satin("r1", "#5c1430", 0.6)
    tower(0.35, 4.6, 0.34, 1.35, satin("t2", "#7c2745", 0.6), satin("r2", "#44102c", 0.6))
    tower(-1.05, 3.2, 0.4, 0.62, a, b)
    tower(1.1, 3.4, 0.46, 0.85, a, b)
    hill(2.6, -0.95, "#f3e3e0", 0.6)


def set_astronaut():
    backdrop("#070b26", "#2b3fc4")
    stars(8, 34, low=-1.6)
    p = satin("pl", "#6f73ee", 0.6)
    ball(0.92, (1.05, 4.0, 0.95), p)
    k = np.linspace(0, 2 * math.pi, 80, endpoint=False)
    o = tube("ring", [(1.45 * math.cos(a), 1.45 * math.sin(a), 0) for a in k], 0.075, satin("rg", "#f2b04c", 0.45), True)
    o.location = (1.05, 4.0, 0.95)
    o.rotation_euler = (math.radians(16), math.radians(-22), 0)
    ball(0.26, (-1.42, 3.4, 0.72), satin("mars", "#e2553a", 0.6))


def set_pirate():
    backdrop("#0c1b3a", "#e9824a")
    stars(5, 20, low=0.5)
    ball(0.62, (-0.98, 5.5, 0.6), glow("fullmoon", "#ffe2a8", 0.5), (1, 0.25, 1))
    for y, z, c, ph in ((4.4, -0.35, "#2f7f93", 0.4), (3.4, -0.62, "#1b6478", 2.0), (2.4, -0.92, "#104a5c", 3.4)):
        g = Grid((-2.8, -0.35, -1.6), (2.8, 0.35, 0.35), 0.03)
        d = meet(g.z - 0.13 * np.cos(g.x * 2.7 + ph), np.abs(g.y) - 0.22, 0.12)
        solid("wave", g, np.broadcast_to(d, np.broadcast_shapes(d.shape)), satin("w" + c, c, 0.4)).location = (0, y, z)
    w = satin("hull", "#8f2f24", 0.5)
    g = Grid((-0.6, -0.25, -0.32), (0.6, 0.25, 0.2), 0.016)
    d = meet(ellipsoid(g, (0, 0, 0.12), (0.52, 0.2, 0.36)), g.z - 0.02 - 0.18 * g.x**2, 0.05)
    solid("hull", g, d, w).location = (1.38, 3.95, -0.02)
    tube("mast", [(1.38, 3.98, 0.0), (1.38, 3.98, 0.5), (1.38, 3.98, 1.16)], 0.03, w)
    g = Grid((-0.45, -0.3, -0.55), (0.45, 0.3, 0.55), 0.016)
    d = ellipsoid(g, (0, 0.35, 0), (0.62, 0.55, 0.78))
    d = meet(np.abs(d) - 0.03, meet(np.abs(g.x) - 0.33, np.abs(g.z) - 0.36, 0.06), 0.03)
    solid("sail", g, meet(d, g.y, 0.02), satin("sail", "#fff6e6", 0.5, 0, 0.3)).location = (1.38, 4.0, 0.6)


def set_fox():
    backdrop("#0a1836", "#4a86bd")
    stars(11, 30, low=0)
    fir(-1.02, 3.6, -0.95, 1.08)
    fir(1.35, 4.4, -0.8, 1.02)
    hill(4.9, -0.75, "#a9c2e2", 0.9, 0.2, 1.2)
    hill(2.4, -1.0, "#eef3fb", 2.2, 0.12)


def set_wizard():
    backdrop("#12082f", "#6b3fcb")
    stars(21, 40, low=-1.2)
    crescent((1.18, 4.4, 1.05), 0.5, -14)
    for x, z, r, t in ((-1.36, 0.52, 0.17, -14), (1.42, -0.3, 0.15, 16), (-1.18, -0.62, 0.11, 10)):
        star((x, 2.6, z), r, glow("topstar", "#ffc540", 0.7), (90, t, 0), 0.07)


def set_queen():
    backdrop("#03201a", "#1c8a63")
    stars(31, 12, low=0.8)
    hill(5.2, -0.95, "#0f5b43", 1, 0.05)
    for x, y in ((-1.42, 3.6), (1.42, 3.6), (-0.8, 5.2), (0.98, 5.2)):
        column(x, y, -1.0, 2.35)


def set_samurai():
    backdrop("#2a3670", "#f1b8a4")
    ball(0.86, (0.95, 6.2, 0.72), glow("sun", "#e23a2c", 0.55), (1, 0.2, 1))
    g = Grid((-2.6, -0.4, -1.8), (2.6, 0.4, 1.2), 0.035)
    r = np.abs(g.x)
    m = meet(g.z - (0.95 - 1.05 * np.sqrt(r**2 + 0.02)), np.abs(g.y) - 0.2, 0.08)
    sn = meet(m - 0.02, -(g.z - 0.42 - 0.1 * np.cos(g.x * 11)), 0.03)
    for name, d, c in (("fuji", m, "#35457f"), ("cap", sn, "#f6f2f4")):
        solid(name, g, d, satin(name, c, 0.6)).location = (-1.0, 5.2, 0.12)
    hill(3.6, -0.9, "#c76a6e", 0.6, 0.14)
    hill(2.5, -1.12, "#8f3a52", 2.6, 0.1)
    r = random.Random(4)
    pink = satin("petal", "#ffd3da", 0.5, 0, 0.2)
    for _ in range(11):
        ball(0.045, (r.uniform(-1.7, 1.7), 2.8, r.uniform(-0.5, 1.7)), pink, (1, 0.35, 0.7), 3)


def set_cat():
    backdrop("#5a2603", "#f0a92f")
    stars(41, 16, low=0.4, colour="#fff0c0")
    lantern(-1.14, 3.0, 0.72, 0.92)
    lantern(1.42, 4.2, 1.2, 0.7)
    hill(3.6, -0.88, "#d9822a", 0.4, 0.12)
    hill(2.5, -1.1, "#a84e16", 2.4, 0.1)


def light(rim):
    """A warm key from the left and the cold light of the night behind, over a low sky."""
    world = bpy.data.worlds.new("sky")
    bpy.context.scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    where, split = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeSeparateXYZ")
    height, tint = nodes.new("ShaderNodeMapRange"), nodes.new("ShaderNodeValToRGB")
    height.inputs[1].default_value = -1
    links.new(where.outputs["Generated"], split.inputs[0])
    links.new(split.outputs[2], height.inputs[0])
    links.new(height.outputs[0], tint.inputs[0])
    links.new(tint.outputs[0], nodes["Background"].inputs[0])
    tint.color_ramp.interpolation = "EASE"
    low, high = tint.color_ramp.elements
    low.position, low.color = 0.2, (0.42, 0.38, 0.42, 1)
    high.position, high.color = 0.9, (1, 0.98, 0.97, 1)
    nodes["Background"].inputs[1].default_value = 0.4
    kit._area("key", (-4.5, -5.5, 5.5), (0, 0, -0.1), 6, 580, (1, 0.9, 0.78))
    kit._area("front", (3, -9, 1.5), (0, 0, -0.1), 7, 145, (1, 0.97, 0.96))
    kit._area("rim", (4, 3.2, 3.2), (0, 0, 0), 3.5, 693, rim)
    kit._area("set", (-3, -1, 6), (0, 4, 0), 5, 205, (1, 0.97, 0.94))
    for lamp in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        lamp.data.shape = "DISK"
        lamp.visible_glossy = lamp.name.startswith(("key", "rim"))


# Each avatar: the character, its world, the light behind it, the point the camera looks at and how much it takes in.
AVATARS = {
    "knight": (knight, set_knight, (0.62, 0.72, 1), (-0.02, 0, 0.16), 2.79),
    "pirate": (pirate, set_pirate, (0.6, 0.8, 1), (0.03, 0, 0.02), 2.82),
    "astronaut": (astronaut, set_astronaut, (0.6, 0.7, 1), (0, 0, -0.06), 2.41),
    "fox": (fox, set_fox, (0.62, 0.78, 1), (0.02, 0, 0.02), 2.56),
    "wizard": (wizard, set_wizard, (0.72, 0.62, 1), (0, 0, 0.24), 2.93),
    "queen": (queen, set_queen, (0.7, 1, 0.85), (0, 0, 0.1), 2.65),
    "samurai": (samurai, set_samurai, (1, 0.75, 0.72), (0, 0, 0.1), 2.74),
    "cat": (cat, set_cat, (1, 0.82, 0.55), (0.02, 0, -0.04), 2.56),
}


def draw(name, out, size, samples):
    character, world, rim, look, span = AVATARS[name]
    kit.start()
    view = bpy.context.scene.view_settings
    view.view_transform, view.look = "Khronos PBR Neutral", "None"
    kit._group(name, character()).rotation_euler = (0, 0, math.radians(20))
    world()
    light(rim)
    kit.camera(where=(look[0], -12, look[2] + 0.6), look=look, lens=100)
    camera = bpy.context.scene.camera.data
    camera.dof.use_dof = False
    camera.sensor_width = span * 100 / 12
    kit.render(out, size, size, samples)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    size, samples = (int(n) for n in sys.argv[2:4]) if len(sys.argv) > 3 else (768, 64)
    for avatar in sys.argv[4:] or AVATARS:
        draw(avatar, str(folder / f"{avatar}.png"), size, samples)
