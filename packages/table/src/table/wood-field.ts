// The numbers behind a table of wooden boards: pure, so that they are tested without a canvas.
import { seeded } from "./grain-field"

/** The seed of the boards of a table, unless a layer gives its own */
export const WOOD_SEED = 13

/** How the boards of a `wood` layer are cut: `planks` rows across one repeat (default 5), each cut into `boards` boards along its length (default 2, their joints staggered from row to row), `rings` growth lines across a board (default 9). `whole` is one piece of wood instead, with no plank, no joint and no seam */
export type WoodOptions = { planks?: number; boards?: number; rings?: number; whole?: boolean }

/** Smooth random values between -1 and 1 on a grid of `across` by `down` cells that wraps both ways, read anywhere in [0, 1): stretched along the boards, so that it bends the grain without blotting it */
function stretched(across: number, down: number, seed: number): (x: number, y: number) => number {
  const random = seeded(seed)
  const grid = Array.from({ length: across * down }, () => random() * 2 - 1)
  const at = (i: number, j: number) => grid[(((j % down) + down) % down) * across + (((i % across) + across) % across)]!
  const ease = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const [fx, fy] = [x * across, y * down]
    const [i, j] = [Math.floor(fx), Math.floor(fy)]
    const [u, v] = [ease(fx - i), ease(fy - j)]
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u
    const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u
    return top + (bottom - top) * v
  }
}

/** The share of a plank's width that its seam takes at each edge, and of a board's length at each joint, at a `size` of 1024 */
const SEAM = 1.6

/**
 * Wooden boards, as numbers between -1 and 1 for a `size` by `size` square, row by row: `planks` rows that run across the square, each cut into `boards` boards whose joints are staggered from row to row, every board a hair lighter or darker than
 * the next, with its own growth lines (`rings` across it, bent slowly along its length) and fine fibres along it, and a thin dark seam between two boards. The boards are clean: no knot, no stain, no scratch. It repeats with no seam: the rows and the
 * joints are whole numbers of the square
 */
export function woodField(size: number, seed: number, { planks = 5, boards = 2, rings = 9, whole = false }: WoodOptions = {}): Float32Array {
  const rows = whole ? 1 : Math.max(1, Math.round(planks))
  const cuts = whole ? 1 : Math.max(1, Math.round(boards))
  const random = seeded(seed)
  // Where each row's joints fall (a share of the length) and each board's tone and phase
  const joints = Array.from({ length: rows }, (_, row) => (row * 0.618 + random() * 0.2) % 1)
  const tones = Array.from({ length: rows * cuts }, () => random() * 2 - 1)
  const phases = Array.from({ length: rows * cuts }, () => random())
  const counts = Array.from({ length: rows * cuts }, () => (whole ? Math.round(rings) : rings * (0.6 + random() * 0.8)))
  // One piece is as wide as many planks: its lines run nearly straight along it and stand at uneven distances from one another, faint under the fibres. Waved as a narrow board's are, they would read as sand
  const bend = stretched(2, whole ? 14 : rows * 2, seed + 31)
  const wave = whole ? 0.06 : 0.35
  const late = whole ? 0.24 : 0.45
  const thread = whole ? 0.6 : 0.45
  const ripple = stretched(7, rows * 4, seed + 43)
  const fibre = stretched(Math.max(4, Math.round(size / 64)), Math.max(8, Math.round(size / 2)), seed + 57)
  const seam = SEAM / Math.max(256, size)
  const field = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    const row = Math.min(rows - 1, Math.floor(v * rows))
    const across = v * rows - row
    for (let x = 0; x < size; x++) {
      const u = x / size
      const along = (((u - joints[row]!) % 1) + 1) % 1
      const cut = Math.min(cuts - 1, Math.floor(along * cuts))
      const inBoard = along * cuts - cut
      const board = row * cuts + cut
      // The growth lines: thin darker bands across the board, bent along its length, sharper on one side as late wood is
      const count = counts[board]!
      const line = 0.5 + 0.5 * Math.sin(2 * Math.PI * (across * count + bend(u, v) * 1.6 + ripple(u, v) * wave + phases[board]! * count))
      const grain = line ** 6 * 2 - 0.25
      let value = tones[board]! * 0.4 - grain * late + fibre(u, v) * thread
      // The seams: a fine dark line along each plank and at each joint
      const edge = Math.min(across, 1 - across) / rows
      const end = Math.min(inBoard, 1 - inBoard) / cuts
      if (!whole && (edge < seam || end < seam)) value = -1
      field[y * size + x] = Math.max(-1, Math.min(1, value))
    }
  }
  return field
}
