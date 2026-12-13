// The numbers behind the wear of a table: pure, so that they are tested without a canvas.
import { seeded } from "./grain-field"

export type WearOptions = {
  /** Fine scuffs, the light marks a card or a sleeve leaves when it is slid: how many in one repeat (default 26) */
  scuffs?: number
  /** Soft smudges, a hair darker than the cloth, where hands have rested: how many in one repeat (default 7) */
  smudges?: number
  /** Faint rings a glass has left: how many in one repeat (default 1) */
  rings?: number
}

/** Adds `amount` round (`x`, `y`) with a soft fall-off over `radius` pixels, wrapping at the edges */
function stamp(field: Float32Array, size: number, x: number, y: number, radius: number, amount: number) {
  const r = Math.ceil(radius)
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy) / radius
      if (d >= 1) continue
      const px = (((Math.round(x) + dx) % size) + size) % size
      const py = (((Math.round(y) + dy) % size) + size) % size
      const fall = 1 - d * d
      field[py * size + px]! += amount * fall * fall
    }
  }
}

/**
 * The wear of a `size` by `size` square of cloth, row by row, as numbers around 0 (positive is lighter, negative darker): a few fine curved scuffs, a few soft smudges and a faint ring, placed at random from `seed`, never a pattern. Each mark wraps at the
 * edges, so the square repeats with no seam; bake it large (a repeat of several card widths) so that the eye never meets the same scuff twice on screen.
 */
export function wearField(size: number, seed: number, { scuffs = 26, smudges = 7, rings = 1 }: WearOptions = {}): Float32Array {
  const field = new Float32Array(size * size)
  const random = seeded(seed)
  // Smudges: broad and very soft, a little darker
  for (let i = 0; i < smudges; i++) {
    const [x, y] = [random() * size, random() * size]
    const radius = size * (0.03 + random() * 0.05)
    const steps = 6
    const angle = random() * Math.PI * 2
    for (let s = 0; s < steps; s++) stamp(field, size, x + Math.cos(angle) * s * radius * 0.35, y + Math.sin(angle) * s * radius * 0.35, radius, -0.05 / steps)
  }
  // Scuffs: thin arcs, lighter, fading at both ends
  for (let i = 0; i < scuffs; i++) {
    let [x, y] = [random() * size, random() * size]
    let angle = random() * Math.PI * 2
    const turn = (random() - 0.5) * 0.02
    const length = size * (0.015 + random() * 0.05)
    const width = Math.max(0.8, size / 1400) * (0.8 + random() * 0.8)
    const strength = 0.12 + random() * 0.18
    for (let s = 0; s < length; s += 0.6) {
      const t = s / length
      stamp(field, size, x, y, width, strength * Math.sin(Math.PI * t) * 0.35)
      x += Math.cos(angle) * 0.6
      y += Math.sin(angle) * 0.6
      angle += turn
    }
  }
  // Rings: a thin circle, stronger on one side, as a glass leaves it
  for (let i = 0; i < rings; i++) {
    const [cx, cy] = [random() * size, random() * size]
    const radius = size * (0.025 + random() * 0.01)
    const start = random() * Math.PI * 2
    const width = Math.max(1, size / 900)
    for (let a = 0; a < Math.PI * 2; a += 0.6 / radius) {
      const side = 0.35 + 0.65 * Math.max(0, Math.cos(a - start))
      stamp(field, size, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, width, -0.06 * side)
    }
  }
  return field
}
