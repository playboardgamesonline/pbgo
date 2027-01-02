"""Throws dice for real and casts three of them in the throw of the 404: cast.py [<which>], a minute, writes `cast.json`, which `notfound.py` draws. `which` is for another throw: 0 is the best one, 1 the next…

Three dice that are thrown together and stop in a row, each with the number that is wanted on top, upright for the reader, never come out of a simulation. But the move of one die is as true turned round the vertical and put elsewhere on the
table, and its sides may be numbered as one likes. So Blender's physics throws hundreds of ten-sided dice, each alone, some spun on a tip; then two that bounce well are brought to the places of the fours and one that turns like a top to the one
of the nought, which stops last. The cast is the best three that never touch nor hide one another.
Each line of `cast.json` is a picture, 60 a second, from the one (`from`) the die is thrown on: where the middle of the die is (x to the right, y away from the reader, z up, a die being 1 high when it lies), then its rotation (w, x, y, z), which
is none for a die that lies with its number upright for the reader. `weight` is what pulls the dice down, in units a second a second.
"""

import json
import math
import random
import sys
from itertools import product
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import notfound
import pbgo3d as kit
import throw

FPS, LENGTH, WEIGHT, COUNT = notfound.FPS, 200, 44, 300
# Where each die stops: to the right, away from the reader, and how far its number leans to the left, in degrees
REST = {"left": (-1.66, 0.04, 9), "middle": (0, -0.05, -6), "right": (1.66, 0.05, -11)}
# The dice that are thrown: how the table holds them and sends them back, how fast they lose their turn, as on felt, their speed along the table and down, how high they are thrown from, and how fast they turn: over themselves, sideways, and
# round the vertical (units and radians a second). The ones of the nought have a tip down, hardly leaning, and turn less than half a side a picture: faster, they would seem to turn backward.
SIDE = {"pace": (2.5, 6), "down": (6, 12), "height": (7, 9), "over": (4, 18), "wild": 7, "top": (-6, 6)}
SIDES = [{"seed": seed, "friction": 0.9, "bounce": 0.9, "drag": 0.7, **SIDE} for seed in (62, 66)]
TOP = {"pace": (1, 4), "down": (6, 12), "height": (7.5, 9), "over": (-1, 1), "wild": 1, "top": (30, 38), "leans": 14}
TOPS = [{"seed": 73, "friction": 0.5, "bounce": 0.6, "drag": 0.4, **TOP}]
# Nearer than this, from middle to middle, two dice may touch; and how many pictures after one another they may be thrown
APART, LATE = 1.43, range(0, 18, 3)
# How each number lies on top of the die, upright for the reader: to the right of it, up for it and out of the die, as rows
LYING = np.array([kit._side(number) for number in range(10)])


def thrown(seed, friction, bounce, drag, pace, down, height, over, wild, top, leans=None):
    """The moves of many dice, each thrown alone from over the table to the right: for each, the places and the rotations, picture by picture."""
    throw.FPS, throw.LENGTH, throw.GRAVITY = FPS, LENGTH, (0, 0, -WEIGHT)
    chance = random.Random(seed)
    scene, _, places = throw._floor(COUNT, friction, bounce)
    solid = kit.d10_solid(3)
    shape = bpy.data.meshes.new_from_object(solid.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(solid)
    dice = []
    for place in places:
        along, high, fall = chance.uniform(*pace), chance.uniform(*height), chance.uniform(*down)
        if leans is None:
            start = Euler([chance.uniform(0, 2 * math.pi) for _ in range(3)]).to_quaternion()
        else:
            start = Euler((math.radians(chance.uniform(-leans, leans)), math.radians(chance.uniform(-leans, leans)), chance.uniform(0, 2 * math.pi))).to_quaternion()
        turn = Vector((chance.uniform(-wild, wild), chance.uniform(*over), chance.uniform(*top)))
        held = [(place + Vector((along * t, 0, high - fall * t)), Quaternion(turn.normalized(), turn.length * t) @ start) for t in (-2 / FPS, -1 / FPS, 0)]
        die = throw._die(scene, shape, friction, bounce, held)
        die.rigid_body.angular_damping = drag
        dice.append(die)
    return np.array([[(*place, *spin) for place, spin in film] for film in throw._film(scene, dice, places)])


def turned(spins):
    """The matrices of rotations (w, x, y, z)."""
    return np.array([Quaternion(spin).to_matrix() for spin in spins])


def seen(places):
    """Where the places are in the picture, from the middle of the dice at rest to the right and up, and how much larger than on the table a die looks there."""
    over = math.radians(notfound.OVER)
    x, y, z = places[:, 0], places[:, 1], places[:, 2] - 0.5
    near = notfound.AWAY / (notfound.AWAY + y * math.cos(over) - z * math.sin(over))
    return x * near, (y * math.sin(over) + z * math.cos(over)) * near, near


def brought(film, rest):
    """The move of a die, turned round the vertical and put so that it stops at `rest` with the number on top upright for the reader. Its places, its rotations and what the cast looks at; none for a die that is not flat in time, that is seen when
    it is thrown, or that goes out of the picture or too near the title."""
    speed = np.linalg.norm(np.diff(film[:, :3], axis=0), axis=1) * FPS
    spin = 2 * np.arccos(np.clip(np.abs((film[1:, 3:] * film[:-1, 3:]).sum(1)), 0, 1)) * FPS
    still = np.nonzero((speed > 0.04) | (spin > 0.12))[0][-1] + 1
    end = np.array(Quaternion(film[-1, 3:]).to_matrix())
    flat = LYING[:, 2] @ end[2]
    if still > LENGTH - 12 or flat.max() < math.cos(math.radians(0.5)):
        return None
    side = LYING[flat.argmax()]
    lies = end @ side.T
    turn = math.radians(rest[2]) - math.atan2(lies[1, 0], lies[0, 0])
    way = np.array(Matrix.Rotation(turn, 3, "Z"))
    places = (film[:, :3] - film[-1, :3]) @ way.T + (*rest[:2], 0.5)
    right, up, near = seen(places)
    room = 0.72 * near
    out = (up - room > notfound.HIGH - notfound.FOOT) | (np.abs(right) - room > notfound.WIDE / 2)
    enters, high = int(np.argmin(out)), places[:, 2]
    hit = next(i for i in range(1, LENGTH - 1) if high[i] < 1 and high[i - 1] >= high[i] < high[i + 1])
    on = places[hit:]
    if not out[0] or out[enters:].any() or (np.abs(right) + room)[hit:].max() > notfound.WIDE / 2 or on[:, 1].min() < -0.95 or on[:, 1].max() > 2.2:
        return None
    rises = [high[i] for i in range(hit, still) if high[i - 1] <= high[i] > high[i + 1]]
    rotations = turned(film[:, 3:])
    return {
        "places": places,
        "rotations": way @ rotations @ side.T,
        "enters": enters,
        "hit": hit,
        "still": int(still),
        # Where it goes, in degrees: 0 to the right, -90 toward the reader
        "way": (math.degrees(turn) + 180) % 360 - 180,
        "rise": max(rises, default=0.5),
        "turns": spin[hit:].sum() / FPS / math.tau,
        "stands": ((np.abs(rotations[:, 2, 2]) > math.cos(math.radians(25))) & (high < 0.8)).sum() / FPS,
    }


def fours(films, rest):
    """The dice that could be a four, the best first: they come from behind, on the left, bounce high, tumble and stop early."""
    found = [{"film": i, **die} for i, die in enumerate(brought(film, rest) for film in films) if die and die["rise"] > 1.25 and die["still"] < 2.15 * FPS and -100 < die["way"] < 5]
    for die in found:
        die["good"] = min(die["rise"], 2.6) + 0.5 * min(die["turns"], 2.4) - 1.6 * abs(die["still"] / FPS - 1.6) - abs(die["way"] + 45) / 90
    return sorted(found, key=lambda die: -die["good"])[:30]


def noughts(films, rest):
    """The dice that could be the nought, the best first: they turn on a tip for a second or more, then fall."""
    found = [die for die in (brought(film, rest) for film in films) if die and die["stands"] > 0.9 and die["still"] < 2.75 * FPS and -165 < die["way"] < -5]
    for die in found:
        die["good"] = die["stands"] + 0.15 * die["turns"] - 0.3 * abs(die["still"] / FPS - 2.4) - abs(die["way"] + 60) / 90
    return sorted(found, key=lambda die: -die["good"])[:30]


def near(one, other):
    """How near two dice look in the picture, from middle to middle, for each pair of pictures they may be thrown on: 0 when they may touch."""
    found = np.zeros((len(LATE), len(LATE)))
    for i, j in product(range(len(LATE)), repeat=2):
        first = max(LATE[i], LATE[j])
        # Both are there from the picture the second one is thrown on
        places = [np.concatenate([die["places"][first - late :], np.repeat(die["places"][-1:], first - late, 0)]) for die, late in ((one, LATE[i]), (other, LATE[j]))]
        if np.linalg.norm(places[0] - places[1], axis=1).min() > APART:
            looks = [np.stack(seen(path)[:2], 1) for path in places]
            found[i, j] = np.linalg.norm(looks[0] - looks[1], axis=1).min()
    return found


def threes(left, middle, right):
    """Every three dice that never touch, with the pictures they are thrown on, the best first: they come the same way, land one after the other, never hide one another, and the nought stops last, soon."""
    pairs = [{(a, b): near(one, other) for (a, one), (b, other) in product(enumerate(ones), enumerate(others))} for ones, others in ((left, middle), (middle, right), (left, right))]
    found = []
    for (a, one), (b, two), (c, three) in product(enumerate(left), enumerate(middle), enumerate(right)):
        # Two dice that move the same way look drawn by hand
        if one["film"] == three["film"]:
            continue
        nearest = np.minimum(np.minimum(pairs[0][a, b][:, :, None], pairs[1][b, c][None]), pairs[2][a, c][:, None])
        dice, ways = (one, two, three), (one["way"], two["way"], three["way"])
        for late in zip(*np.nonzero(nearest > 1)):
            if min(late) > 0:
                continue
            good = sum(die["good"] for die in dice) - (max(ways) - min(ways)) / 45 + 1.5 * min(0, nearest[late] - 1.35)
            late = [LATE[i] for i in late]
            hits = sorted(die["hit"] + start for die, start in zip(dice, late))
            ends = [(die["still"] + start) / FPS for die, start in zip(dice, late)]
            good -= sum(max(0, 4 - gap) / 10 for gap in np.diff(hits)) + 0.03 * max(0, hits[2] - hits[0] - 20)
            good -= 2 * max(0, max(ends[0], ends[2]) + 0.25 - ends[1]) + 2 * max(0, ends[1] - 2.6)
            found.append((good, dice, late))
    found.sort(key=lambda three: -three[0])
    # One throw for each three dice, whenever they are thrown
    return [three for i, three in enumerate(found) if not any(all(die is same for die, same in zip(three[1], before[1])) for before in found[:i])]


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    sides, tops = (np.concatenate([thrown(**batch) for batch in batches]) for batches in (SIDES, TOPS))
    left, middle, right = fours(sides, REST["left"]), noughts(tops, REST["middle"]), fours(sides, REST["right"])
    found = threes(left, middle, right)
    print(len(left), "and", len(right), "fours,", len(middle), "noughts,", len(found), "throws")
    good, dice, late = found[int(args[0]) if args else 0]
    # The film begins when the first one comes in the picture
    begins = min(die["enters"] + start for die, start in zip(dice, late)) - 1
    cast = {}
    for name, die, start in zip(REST, dice, late):
        print(f"{name}: thrown on {start}, way {die['way']:.0f}, rises to {die['rise']:.2f}, {die['turns']:.1f} turns, {die['stands']:.2f} s on a tip, still at {(die['still'] + start - begins) / FPS:.2f} s")
        poses = [[*place, *Matrix(rotation).to_quaternion()] for place, rotation in zip(die["places"], die["rotations"])][die["enters"] - 1 : die["still"] + 1]
        # It lies on the table for good
        poses.append([*REST[name][:2], 0.5, *Quaternion((0, 0, 1), math.radians(REST[name][2]))])
        cast[name] = {"from": start + die["enters"] - 1 - begins, "poses": [[round(float(v), 4) for v in pose] for pose in poses]}
    body = ",\n".join(f'    "{name}": {{"from": {die["from"]}, "poses": [\n' + ",\n".join(f"      {json.dumps(pose)}" for pose in die["poses"]) + "\n    ]}" for name, die in cast.items())
    (Path(__file__).resolve().parent / "cast.json").write_text(f'{{\n  "weight": {WEIGHT},\n  "dice": {{\n{body}\n  }}\n}}\n')
