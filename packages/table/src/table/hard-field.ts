import { seeded } from "./grain-field"
import { WOOD_SEED, woodField, type WoodOptions } from "./wood-field"

// The relief of the hard tables: a plate of metal, brushed and dented here and there, and thick boards. Pure, so that they are tested without a canvas.

/** Dents in a repeat of the plate, about one for each player's place: a plate that has been used, not one that was beaten */
const DENTS = 7

/** The height of a plate of dark metal on a `size` by `size` square that repeats with no seam: the fine lines of its brushing, which run across it, and a few shallow dents with a soft rim */
export function metalHeights(size: number, seed: number): Float32Array {
  const random = seeded(seed)
  const out = new Float32Array(size * size)
  // the brushing: every row its own fine lines, each a stretch of noise drawn out along the row
  const cells = 24
  for (let y = 0; y < size; y++) {
    const line = Float32Array.from({ length: cells }, () => random() * 2 - 1)
    for (let x = 0; x < size; x++) {
      const at = (x / size) * cells
      const i = Math.floor(at)
      const t = at - i
      out[y * size + x] = 0.045 * (line[i]! * (1 - t) + line[(i + 1) % cells]! * t)
    }
  }
  for (let n = 0; n < DENTS; n++) {
    const [cx, cy] = [random() * size, random() * size]
    const radius = size * (0.007 + 0.014 * random() ** 1.5)
    const long = 1 + random() * 0.9
    const turn = random() * Math.PI
    const deep = 0.5 + random() * 0.5
    const reach = Math.ceil(radius * long * 1.7)
    for (let j = -reach; j <= reach; j++)
      for (let i = -reach; i <= reach; i++) {
        const u = (i * Math.cos(turn) + j * Math.sin(turn)) / (radius * long)
        const v = (j * Math.cos(turn) - i * Math.sin(turn)) / radius
        const r = Math.hypot(u, v)
        if (r > 1.7) continue
        // a hollow, and the metal it pushed up round it
        const depth = -Math.exp(-((r / 0.62) ** 2)) + 0.09 * Math.exp(-(((r - 1.12) / 0.24) ** 2))
        const x = (((Math.round(cx) + i) % size) + size) % size
        const y = (((Math.round(cy) + j) % size) + size) % size
        out[y * size + x]! += depth * deep * radius * 0.06
      }
  }
  return out
}

/** How the boards of a hewn table are cut: few and thick, each as long as a repeat, with a fine grain that runs nearly straight */
export const PLANKS = { planks: 5, boards: 1, rings: 12, wave: 0.5 } satisfies WoodOptions

/** The share of a board, from each of its long edges, that is worn round */
const WORN = 0.07

/** The height of thick boards on a square that repeats with no seam, in step with the `wood` layer of the same boards: their long edges worn round down to the gap between two, a surface that the adze left uneven, and the grain that stands a little out of it */
export function plankHeights(size: number, seed = WOOD_SEED): Float32Array {
  const random = seeded(seed + 5)
  const grain = woodField(size, seed, PLANKS)
  const hewn = Array.from({ length: PLANKS.planks }, () => Array.from({ length: 12 }, () => random() * 2 - 1))
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = (y / size) * PLANKS.planks
    const board = Math.min(PLANKS.planks - 1, Math.floor(v))
    const edge = Math.min(v - board, board + 1 - v) / WORN
    const round = edge < 1 ? -4.5 * (1 - edge) ** 2 : 0
    for (let x = 0; x < size; x++) {
      const at = (x / size) * 12
      const i = Math.floor(at)
      const t = at - i
      const ease = t * t * (3 - 2 * t)
      const cut = hewn[board]![i]! * (1 - ease) + hewn[board]![(i + 1) % 12]! * ease
      out[y * size + x] = round + 1.1 * cut * Math.sin(Math.PI * (v - board)) + 0.14 * grain[y * size + x]!
    }
  }
  return out
}
