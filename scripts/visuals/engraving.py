"""The faces of the coin, drawn as an engraver does: flat, with their light and their shade made of fine lines.

`star()` and `border()` give two pictures of a face, from 0 to 1, on a square that spans the width of one unit: where the metal is polished, and where it is cut."""

import math

import numpy as np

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


def border():
    """The ring both faces share, with its short marks."""
    ticks = _line(_spokes(72)[1], 0.007) * (AWAY > 0.895) * (AWAY < 0.935)
    return np.maximum(_line(AWAY - 0.875, 0.006), ticks), np.zeros_like(AWAY)


def star():
    outline = _points(0.84, 0.34, 6)
    across = _spokes(6)[1]
    polished, cut = _ink(outline), _line(outline - 0.018, 0.007)
    # One half of each point is left bright, the other is shaded with lines along its edge
    cut = np.maximum(cut, _lines(outline - 0.018, 0.015, 0.006) * (outline > 0.026) * (across > 0))
    cut = np.maximum(cut, _line(across, 0.007) * (outline > 0.018))
    for first, inner, outer, width in ((90, 0.40, 0.66, 0.0085), (95, 0.44, 0.58, 0.006)):
        rays = _line(_spokes(36, first)[1], width) * (AWAY > inner) * (AWAY < outer)
        polished = np.maximum(polished, rays * (outline < -0.035))
    polished = np.maximum(polished, _small_stars(0.76, 0.075, 0.018))
    polished = np.maximum(polished, border()[0])
    # The rosette in its middle
    along, across = _spokes(8)
    petals = _ink(0.016 * np.sin(math.pi * np.clip(along / 0.098, 0, 1) ** 0.8) - np.abs(across)) * (along < 0.098)
    rosette = np.maximum(_line(AWAY - 0.112, 0.009), (1 - petals) * (AWAY < 0.1) * (AWAY > 0.024) * 0.9)
    return polished, np.where(AWAY < 0.115, rosette, cut)
