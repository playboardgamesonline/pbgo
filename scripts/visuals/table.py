"""The model of a picture made with the kit: a few pieces at night. Copy it to begin another one.

python scripts/visuals/table.py <out.png> [width] [height] [samples]
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pbgo3d as kit

out = sys.argv[1]
width, height, samples = (int(v) for v in (sys.argv[2:5] + ["1440", "720", "48"][len(sys.argv[2:5]) :]))

kit.start()
kit.night_ground()

# The dice in the middle, the biggest shape of the picture.
kit.place(kit.die("red", 5), -0.62, 0, turn=24)
kit.place(kit.die("blue", 3), 0.62, 0.15, turn=-18)
kit.place(kit.die("white", 6), 0.02, 0.1, turn=38, on=1.0)
# The cards behind them, a suit each.
kit.place(kit.card("spade", 1.5), -2.5, 0.7, turn=20)
kit.place(kit.card("heart", 1.5), -1.35, 1.25, turn=8)
kit.place(kit.card("club", 1.5), 1.35, 1.25, turn=-8)
kit.place(kit.card("diamond", 1.5), 2.5, 0.7, turn=-8)
# The small pieces in front, in twos and threes, one of them fallen.
kit.place(kit.pawn("green"), -2.35, -0.95)
kit.place(kit.pawn("blue"), -1.8, -1.35)
kit.place(kit.pawn("red"), -2.75, -1.6, turn=60, tilt=(90, 0))
kit.place(kit.tokens(["red", "white", "green", "blue"]), 1.75, -0.95)
kit.place(kit.token("white"), 1.15, -1.45)
kit.place(kit.coin("silver"), 0.1, -1.35, turn=10)
kit.place(kit.coin("gold"), -0.55, -1.75)
kit.place(kit.bag(), 3.75, 0.1, turn=-12)
kit.place(kit.pawn("black"), 2.5, -1.2)

kit.light(target=(0, 0, 1))
kit.camera(where=(0, -17, 3.6), look=(0.3, 0, 1.0), lens=62, focus=(0, -0.6, 1))
kit.render(out, width, height, samples)
