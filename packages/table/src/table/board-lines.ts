import { seeded } from "./grain-field"

/** The seed of the drawn boards of a table */
export const BOARDS_SEED = 17

/** One line of the drawing: points along it, each with half its width there, in shares of one repeat of the mat. `seam` is the line between two planks, `grain` a vein of the wood, `knot` the small eye that veins go round */
export type BoardLine = { kind: "seam" | "grain" | "knot"; points: { x: number; y: number; half: number }[] }

export type DrawnBoards = {
  /** How light each plank is beside the others, -1 to 1, from the first row to the last */
  tones: number[]
  lines: BoardLine[]
}

/** How many points a line that crosses the whole repeat is drawn with */
const STEPS = 64

/** From -0.5 to 0.5: how far `a` is from `b` on a repeat, by the shorter way round */
const around = (a: number, b: number) => ((((a - b + 0.5) % 1) + 1) % 1) - 0.5

/**
 * Wooden boards as an illustrator draws them: `planks` rows that run along x, each parted from the next by a dark line that swells and thins, with `veins` thin lines along it that taper at both ends and start and stop where they like, and in one plank
 * out of three a small knot that the veins part to go round. Everything repeats on both axes: a line that leaves the square by one side is drawn again on the other
 */
export function drawnBoards(seed: number, { planks = 9, veins = 6 }: { planks?: number; veins?: number } = {}): DrawnBoards {
  const rows = Math.max(1, Math.round(planks))
  const height = 1 / rows
  const random = seeded(seed)
  const between = (from: number, to: number) => from + random() * (to - from)
  // A slow wave that repeats: whole turns only
  const wave = () => {
    const [a, b, c] = [random() * 6.283, random() * 6.283, random() * 6.283]
    return (x: number) => (Math.sin(6.283 * 2 * x + a) + 0.7 * Math.sin(6.283 * 3 * x + b) + 0.4 * Math.sin(6.283 * 7 * x + c)) / 2.1
  }
  const tones = Array.from({ length: rows }, () => random() * 2 - 1)
  const lines: BoardLine[] = []

  for (let row = 0; row < rows; row++) {
    const top = row * height
    const edge = wave()
    const swell = wave()
    // The seam runs the whole width, so it closes on itself, and it nearly vanishes where it is thinnest
    lines.push({
      kind: "seam",
      points: Array.from({ length: STEPS + 1 }, (_, i) => {
        const x = i / STEPS
        return { x, y: top + edge(x) * height * 0.025, half: height * (0.012 + 0.009 * swell(x)) }
      }),
    })

    const knot = row % 3 === 1 ? { x: random(), y: top + height * between(0.4, 0.6), wide: between(0.018, 0.028), high: height * between(0.05, 0.075) } : null
    const drift = wave()
    for (let vein = 0; vein < veins; vein++) {
      const rest = top + height * ((vein + 0.5 + between(-0.3, 0.3)) / veins) * 0.86 + height * 0.07
      const own = wave()
      const start = random()
      const length = between(0.35, 0.95)
      const half = height * between(0.004, 0.0095)
      const steps = Math.ceil(length * STEPS)
      lines.push({
        kind: "grain",
        points: Array.from({ length: steps + 1 }, (_, i) => {
          const t = i / steps
          const x = start + t * length
          let y = rest + (drift(x) * 0.05 + own(x) * 0.02) * height
          if (knot) {
            // The veins part round the knot, the nearest the most, and close again a little farther along
            const near = Math.exp(-((around(x, knot.x) / (knot.wide * 2.6)) ** 2))
            const side = rest < knot.y ? -1 : 1
            y += side * near * Math.max(0, knot.high * 2.4 - Math.abs(rest - knot.y) * 0.45)
          }
          // Kept inside its plank, tapered to nothing at both ends
          return { x, y: Math.min(top + height * 0.95, Math.max(top + height * 0.05, y)), half: half * Math.sin(Math.PI * t) ** 0.6 }
        }),
      })
    }
    if (knot) {
      lines.push({
        kind: "knot",
        points: Array.from({ length: 13 }, (_, i) => ({ x: knot.x + knot.wide * (i / 6 - 1), y: knot.y, half: knot.high * Math.sin((Math.PI * i) / 12) })),
      })
    }
  }
  return { tones, lines }
}
