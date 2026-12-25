import { seeded } from "./grain-field"

// The folds of a drawn cloth, as strokes on a square that repeats: pure, so that they are tested without a canvas.

type Point = { x: number; y: number }

/** One stroke of a drawn cloth, in shares of the repeat: a soft band of light or of shadow, or a fine line of the pen, along a curve given by its four points. A point may lie past the square: what crosses an edge comes back on the other */
export type DrapeFold = { kind: "light" | "dark" | "line"; spine: [Point, Point, Point, Point]; width: number; strength: number }

/** How many times a soft band is laid, each wider than the last, to be soft at its sides */
export const DRAPE_PASSES = 18

/** The folds of a cloth, `count` across the repeat: each a band of light with a hollow on one side and one to three strokes of the pen, long, nearly straight and opening a little as it falls. The same for the same `seed` */
export function drapeFolds(count: number, seed: number): DrapeFold[] {
  const random = seeded(seed)
  const between = (low: number, high: number) => low + (high - low) * random()
  const folds: DrapeFold[] = []
  for (let i = 0; i < count; i++) {
    const x = (i + between(0.15, 0.85)) / count
    const y = random()
    const long = between(0.45, 0.85)
    const lean = between(-0.75, 0.75) / count
    const side = random() < 0.5 ? -1 : 1
    const spine = (off: number, from: number, length: number, open: number): DrapeFold["spine"] => [
      { x: x + off, y: y + from },
      { x: x + off + lean * 0.1, y: y + from + length * 0.35 },
      { x: x + off + lean * 0.45 + open * 0.4, y: y + from + length * 0.7 },
      { x: x + off + lean + open, y: y + from + length },
    ]
    const width = between(0.35, 0.8) / count
    folds.push({ kind: "dark", spine: spine((side * width) / 1.5, 0, long, 0), width: width * 1.5, strength: between(0.6, 0.95) })
    folds.push({ kind: "light", spine: spine(0, 0, long, 0), width, strength: between(0.45, 0.9) })
    const lines = 2 + Math.floor(random() * 3)
    for (let k = 0; k < lines; k++)
      folds.push({ kind: "line", spine: spine(between(-0.5, 0.5) * width, between(0.02, 0.2), long * between(0.35, 0.7), (between(-0.5, 0.5)) / count), width: between(0.0009, 0.0016), strength: between(0.5, 0.9) })
  }
  return folds
}
