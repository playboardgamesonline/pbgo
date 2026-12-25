"""Throws dice for real and keeps the best throw: throw.py [<seed>], a minute or two, writes `throw.json` for the die of `title.py`.

A move of a die that is drawn by hand never looks thrown: its weight, its bounces and its turns have to agree. So Blender's physics throws many dice at once over a floor, and the one kept is the one that comes from
over the letter before its place, turns the most, and stops with a side to the reader. The floor is the line the letters stand on, seen from its edge. A second floor, that ends just before the die, gives the way it
leaves: it tips over toward the reader, off the edge, and falls.
Each line of `throw.json` is a picture: where the middle of the die is from its place (x to the right, y away from the reader, z up, a die being 1 wide), then its rotation from its rest (w, x, y, z).
"""

import json
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Quaternion, Vector

FPS, APART, LENGTH = 30, 60, 90
GRAVITY = (0, 0, -42)
# The room of the clip over the die and under it: what is out of it is not kept.
TOP, FOOT = 4.5, -3.6
FLAT = Quaternion((1, 0, 0, 0))


def _floor(count, friction, restitution, depth=None):
    """An empty world with a floor for `count` dice, far enough from each other never to touch: one large floor, or one for each die that ends `depth` in front of its middle."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps, scene.gravity, scene.frame_end = FPS, GRAVITY, LENGTH
    bpy.ops.rigidbody.world_add()
    world = scene.rigidbody_world
    world.substeps_per_frame, world.solver_iterations, world.point_cache.frame_end = 20, 30, LENGTH
    row = math.ceil(count**0.5)
    places = [Vector((APART * (i % row), APART * (i // row), 0)) for i in range(count)]
    width = APART * row * 2 + 200
    grounds = [((0, 0, -2), (width, width, 4))] if depth is None else [(place + Vector((0, 10 - depth, -2)), (20, 20, 4)) for place in places]
    for middle, size in grounds:
        bpy.ops.mesh.primitive_cube_add(size=1, location=middle)
        ground = bpy.context.object
        ground.scale = size
        bpy.ops.object.transform_apply(location=False)
        bpy.ops.rigidbody.object_add(type="PASSIVE")
        ground.rigid_body.friction, ground.rigid_body.restitution, ground.rigid_body.collision_shape = friction, restitution, "BOX"
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -500))
    shape = bpy.context.object
    corners = shape.modifiers.new("corners", "BEVEL")
    corners.width, corners.segments = 0.14, 4
    bpy.ops.object.modifier_apply(modifier="corners")
    return scene, shape.data, places


def _die(scene, shape, friction, restitution, poses):
    """A die that a hand holds for the first pictures, one of `poses` (a place and a rotation) each, then lets go: their pace is the speed it leaves with."""
    die = bpy.data.objects.new("die", shape)
    scene.collection.objects.link(die)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = die
    die.select_set(True)
    bpy.ops.rigidbody.object_add(type="ACTIVE")
    body = die.rigid_body
    body.collision_shape, body.use_margin, body.collision_margin = "CONVEX_HULL", True, 0
    body.friction, body.restitution, body.linear_damping, body.angular_damping = friction, restitution, 0.04, 0.06
    die.rotation_mode = "QUATERNION"
    for frame, (place, spin) in enumerate(poses, 1):
        die.location, die.rotation_quaternion = place, spin
        die.keyframe_insert("location", frame=frame)
        die.keyframe_insert("rotation_quaternion", frame=frame)
    for curve in die.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for point in curve.keyframe_points:
            point.interpolation = "LINEAR"
    for frame, held in ((1, True), (len(poses), True), (len(poses) + 1, False)):
        body.kinematic = held
        body.keyframe_insert("kinematic", frame=frame)
    return die


def _film(scene, dice, places):
    """The place and the rotation of each die, picture by picture."""
    films = [[] for _ in dice]
    for frame in range(1, LENGTH + 1):
        scene.frame_set(frame)
        graph = bpy.context.evaluated_depsgraph_get()
        for film, die, place in zip(films, dice, places):
            pose = die.evaluated_get(graph).matrix_world
            film.append((pose.translation - place, pose.to_quaternion()))
    return films


def _between(a, b):
    angle = a.rotation_difference(b).angle
    return min(angle, 2 * math.pi - angle)


def _turns(film):
    return sum(_between(a[1], b[1]) for a, b in zip(film, film[1:]))


def thrown(chance, count=360):
    scene, shape, places = _floor(count, 0.5, 0.8)
    dice = []
    for place in places:
        pace, height = chance.uniform(1, 4), chance.uniform(4.2, 5.2)
        start = Euler([chance.uniform(0, 2 * math.pi) for _ in range(3)]).to_quaternion()
        roll = Vector((chance.uniform(-7, 7), chance.uniform(6, 20), chance.uniform(-7, 7)))
        poses = []
        for late in (-2 / FPS, -1 / FPS, 0):
            poses.append((place + Vector((pace * late, 0, height - 5 * late)), Quaternion(roll.normalized(), roll.length * late) @ start))
        dice.append(_die(scene, shape, 0.5, 0.8, poses))
    best = None
    for film in _film(scene, dice, places):
        rest, flat = film[-1]
        if abs(rest.z - 0.5) > 0.03:
            continue
        # The room is turned round the die, so that it shows a side to the reader when it stops
        side = next(axis for axis in (flat @ Vector(v) for v in ((1, 0, 0), (0, 1, 0), (0, 0, 1))) if abs(axis.z) < 0.2)
        askew = math.atan2(side.y, side.x)
        for quarter in range(4):
            room = Quaternion((0, 0, 1), quarter * math.pi / 2 - askew)
            seen = [(room @ (place - rest), room @ spin @ flat.conjugated() @ room.conjugated()) for place, spin in film]
            stops = next(i for i in range(len(seen)) if all(p.length < 0.012 and _between(q, FLAT) < 0.02 for p, q in seen[i:]))
            kept = seen[2 : stops + 1]
            across, deep = [place.x for place, _ in kept], [place.y for place, _ in kept]
            over_the_letter = -1.7 < across[0] < -0.9 and min(across) > -1.8 and max(across) < 0.35 and -1.4 < min(deep) and max(deep) < 0.8
            lands = next(i for i, (place, _) in enumerate(kept) if place.z < 0.35)
            bounces = 0.9 < max(place.z for place, _ in kept[lands:]) < 2
            if over_the_letter and bounces and len(kept) < 66 and (best is None or _turns(kept) > _turns(best)):
                best = kept
    return best


def leaves(chance, count=60):
    scene, shape, places = _floor(count, 1.5, 0.2, depth=0.9)
    dice = []
    for place in places:
        tip = Vector((chance.uniform(5, 9), chance.uniform(-0.8, 0.8), chance.uniform(-0.8, 0.8)))
        poses = []
        # It takes its speed in six pictures, on its front edge
        for step in range(7):
            spin = Quaternion(tip.normalized(), tip.length * step**2 / 12 / FPS)
            lean = 0.36 * sum(abs(v) for v in spin.conjugated() @ Vector((0, 0, 1))) + 0.14
            turned = tip.length * step**2 / 12 / FPS
            ahead = 0.36 * (1 - math.cos(turned) + math.sin(turned)) + 0.14 * turned
            poses.append((place + Vector((0, -ahead, lean)), spin))
        dice.append(_die(scene, shape, 1.5, 0.2, poses))
    # The one that turns the most on its way down, and falls straight
    best = None
    for film in _film(scene, dice, places):
        kept = [(place - Vector((0, 0, 0.5)), spin) for place, spin in film]
        gone = next((i for i, (place, _) in enumerate(kept) if place.z < FOOT), None)
        if gone and max(abs(place.x) for place, _ in kept[:gone]) < 0.4 and (best is None or _turns(kept[:gone]) > _turns(best)):
            best = kept[: gone + 1]
    return best


if __name__ == "__main__":
    chance = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 14)
    moves = {"leaves": leaves(chance), "thrown": thrown(chance)}
    for name, film in moves.items():
        print(name, len(film), "pictures", round(math.degrees(_turns(film))), "degrees", [round(v, 2) for v in film[0][0]], [round(v, 2) for v in film[-1][0]])
    lines = {name: [[round(v, 4) for v in (*place, *spin)] for place, spin in film] for name, film in moves.items()}
    body = ",\n".join(f'  "{name}": [\n' + ",\n".join(f"    {json.dumps(line)}" for line in film) + "\n  ]" for name, film in lines.items())
    (Path(__file__).resolve().parent / "throw.json").write_text("{\n" + body + "\n}\n")
