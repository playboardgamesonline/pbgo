"""The faces of the coin, drawn as an engraver does: flat, with their light and their shade made of fine lines.

`star()` and `horse()` give two pictures of a face, from 0 to 1, on a square that spans the width of one unit: where the metal is polished, and where it is cut."""

import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIDE = 1600
_down, _across = (np.mgrid[0:SIDE, 0:SIDE] + 0.5) / SIDE * 2 - 1
AWAY, ANGLE = np.hypot(_across, _down), np.degrees(np.arctan2(-_down, _across))


def _ink(distance):
    """A shape from the distance to its outline, positive inside, with a soft edge."""
    return np.clip(distance * SIDE / 3 + 0.5, 0, 1)


def _line(distance, width):
    return _ink(width / 2 - np.abs(distance))


def _lines(distance, step, width):
    return _line(distance - np.round(distance / step) * step, width)


def _spokes(count, first=90):
    """Along the nearest of `count` spokes, and across it. `first` is the angle of one of them."""
    turned = np.radians((ANGLE - first + 180 / count) % (360 / count) - 180 / count)
    return AWAY * np.cos(turned), AWAY * np.sin(turned)


def _points(tip, hollow, count):
    """The distance to the outline of a star, positive inside."""
    along, across = _spokes(count)
    x, y = hollow * math.cos(math.pi / count), hollow * math.sin(math.pi / count)
    return ((tip - along) * y - np.abs(across) * (tip - x)) / math.hypot(tip - x, y)


def _small_stars(away, size, waist):
    """A star of four points on each of the six spokes between the points of the large one."""
    along, across = _spokes(6, 60)
    reach, turned = np.hypot(along - away, across), np.arctan2(across, along - away)
    turned = (turned + math.pi / 4) % (math.pi / 2) - math.pi / 4
    return _ink(((size - reach * np.cos(turned)) * waist - np.abs(reach * np.sin(turned)) * (size - waist)) / size)


def _rays(inner, outer):
    """Fine rays all round, a long one then a short one."""
    long = _line(_spokes(36)[1], 0.0085) * (AWAY > inner) * (AWAY < outer)
    return np.maximum(long, _line(_spokes(36, 95)[1], 0.006) * (AWAY > inner + 0.04) * (AWAY < outer - 0.08))


def _border():
    """The ring both faces share, with its short marks."""
    ticks = _line(_spokes(72)[1], 0.007) * (AWAY > 0.895) * (AWAY < 0.935)
    return np.maximum(_line(AWAY - 0.875, 0.006), ticks)


def star():
    outline = _points(0.84, 0.34, 6)
    across = _spokes(6)[1]
    polished, cut = _ink(outline), _line(outline - 0.018, 0.007)
    # One half of each point is left bright, the other is shaded with lines along its edge
    cut = np.maximum(cut, _lines(outline - 0.018, 0.015, 0.006) * (outline > 0.026) * (across > 0))
    cut = np.maximum(cut, _line(across, 0.007) * (outline > 0.018))
    polished = np.maximum(polished, _rays(0.40, 0.66) * (outline < -0.035))
    polished = np.maximum(polished, _small_stars(0.76, 0.075, 0.018))
    polished = np.maximum(polished, _border())
    # The rosette in its middle
    along, across = _spokes(8)
    petals = _ink(0.016 * np.sin(math.pi * np.clip(along / 0.098, 0, 1) ** 0.8) - np.abs(across)) * (along < 0.098)
    rosette = np.maximum(_line(AWAY - 0.112, 0.009), (1 - petals) * (AWAY < 0.1) * (AWAY > 0.024) * 0.9)
    return polished, np.where(AWAY < 0.115, rosette, cut)


# The horse's head, in flat planes as the points of the star are: on a sheet 1000 wide whose middle is `MIDDLE`. The lines of the neck, from its crest to its throat, then its base.
MIDDLE, UNIT = (497, 405), 0.00182
CREST = [(545, 92), (440, 128), (345, 205), (275, 320), (225, 450), (190, 572)]
BACK = [(560, 175), (490, 270), (425, 400), (385, 530), (372, 672)]
FRONT = [(556, 292), (532, 400), (512, 540), (524, 752)]
THROAT = [(578, 336), (572, 430), (578, 560), (628, 806)]
# The planes of the head: whether each is in the light, and the angle of its lines when it is in the shade
HEAD = [
    (True, 0, [(545, 92), (612, 122), (650, 212), (560, 175)]),
    (True, 0, [(612, 122), (690, 128), (812, 205), (735, 238), (650, 212)]),
    (False, 62, [(560, 175), (650, 212), (640, 338), (578, 336), (556, 292)]),
    (True, 0, [(650, 212), (735, 238), (704, 322), (640, 338)]),
    (True, 0, [(812, 205), (872, 246), (890, 292), (838, 296), (735, 238)]),
    (False, 20, [(735, 238), (838, 296), (890, 292), (878, 330), (846, 362), (806, 346), (704, 322)]),
    (True, 0, [(560, 98), (606, 6), (600, 118)]),
    (False, 75, [(606, 6), (640, 72), (636, 122), (600, 118)]),
]
# The locks of the mane: where each starts and ends on the crest, from 0 to 1, and its tip
LOCKS = [(0.0, 0.2, (418, 38)), (0.14, 0.36, (288, 78)), (0.3, 0.52, (186, 164)), (0.46, 0.68, (118, 278)), (0.62, 0.84, (84, 402)), (0.78, 1.0, (86, 530))]


def _curve(points, start=0.0, end=1.0, steps=40):
    """A smooth line through points, or a part of it."""
    points = np.array([points[0], *points, points[-1]], float)
    out = []
    for t in np.linspace(start, end, steps) * (len(points) - 3):
        i = min(int(t), len(points) - 4)
        a, b, c, d = points[i : i + 4]
        t -= i
        out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)))
    return out


def _bow(start, end, by):
    """A line between two points that bends to its side, `by` a share of its length."""
    (ax, ay), (bx, by_) = start, end
    middle = ((ax + bx) / 2 + (by_ - ay) * by, (ay + by_) / 2 - (bx - ax) * by)
    return _curve([start, middle, end], steps=16)


def _planes():
    """Every plane of the horse: in the light or not, the angle of its lines, its outline."""
    yield True, 0, _curve(CREST) + _curve(BACK)[::-1]
    yield False, 78, _curve(BACK) + _curve(FRONT)[::-1]
    yield True, 0, _curve(FRONT) + _curve(THROAT)[::-1]
    for start, end, tip in LOCKS:
        root = _curve(CREST, start, end)
        half = root[len(root) // 2]
        yield True, 0, _bow(root[0], tip, -0.16) + _bow(tip, half, 0.12)
        yield False, math.degrees(math.atan2(half[1] - tip[1], tip[0] - half[0])) + 24, _bow(half, tip, -0.12) + _bow(tip, root[-1], 0.05)
    yield from HEAD


def horse():
    side = SIDE * 2

    def place(points):
        return [((x - MIDDLE[0]) * UNIT * SIDE + SIDE, (y - MIDDLE[1]) * UNIT * SIDE + SIDE) for x, y in points]

    def sheet(paint):
        made = Image.new("L", (side, side))
        paint(ImageDraw.Draw(made))
        return np.asarray(made.resize((SIDE, SIDE), Image.BOX), float) / 255

    planes = [(light, angle, place(points)) for light, angle, points in _planes()]
    body = sheet(lambda pen: [pen.polygon(points, fill=255) for *_, points in planes])
    cut = np.zeros_like(body)
    for light, angle, points in planes:
        inside = sheet(lambda pen: pen.polygon(points, fill=255))
        edge = sheet(lambda pen: pen.line([*points, points[0]], fill=255, width=round(0.007 * SIDE), joint="curve"))
        lines = 0 if light else _lines(_across * math.sin(math.radians(angle)) + _down * math.cos(math.radians(angle)), 0.015, 0.006)
        # A plane is over the ones before it, their lines included
        cut = np.maximum(cut * (1 - inside), np.maximum(inside * lines, edge))
    # The eye, the nostril and the mouth
    eye, nostril, mouth = place([(664, 176), (690, 162), (716, 184), (690, 192)]), place([(852, 262), (868, 258), (874, 276), (858, 280)]), place([(884, 318), (846, 322), (812, 312)])
    details = sheet(lambda pen: (pen.polygon(eye, fill=255), pen.polygon(nostril, fill=255), pen.line(mouth, fill=255, width=round(0.012 * SIDE))))
    cut = np.maximum(cut, details)

    wide = np.asarray(Image.fromarray((body * 255).astype("uint8")).resize((400, 400)).filter(ImageFilter.MaxFilter(17)).resize((SIDE, SIDE)), float) / 255
    polished = np.maximum(body, _rays(0.30, 0.70) * (wide < 0.5) * (np.abs(ANGLE + 31) < 41))
    # The rays shine in front of its chest, and the small stars where they have the room
    stars = _small_stars(0.76, 0.075, 0.018)
    for first in range(6):
        near = np.abs((ANGLE - 60 * first + 180) % 360 - 180) < 30
        if (wide * near * (stars > 0)).max() < 0.5:
            polished = np.maximum(polished, stars * near)
    return np.maximum(polished, _border()), cut
