import { seeded } from "./grain-field"

// The relief of the grounds a table can be set on instead of its cloth: a beach whose sand the wind has rippled, a field of snow. Pure, so that they are tested without a canvas.

/** A smooth noise between -1 and 1 that closes on itself: `cells` random values across the square, eased from one to the next */
function wrapped(cells: number, random: () => number): (u: number, v: number) => number {
  const grid = Float32Array.from({ length: cells * cells }, () => random() * 2 - 1)
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)]!
  return (u, v) => {
    const x = u * cells
    const y = v * cells
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const [s, t] = [ease(x - i), ease(y - j)]
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
  }
}

/** Ripples of sand across the square, about: whole, so that they meet at its edges */
const RIPPLES = 26

/**
 * The height of the sand on a `size` by `size` square that repeats with no seam: the ripples the wind draws, which wander, thin out and die where it did not blow, each with a gentle side and a steep one, on low mounds, and the grain of the sand over it all
 */
export function sandHeights(size: number, seed: number): Float32Array {
  const random = seeded(seed)
  const bend = [wrapped(3, random), wrapped(7, random), wrapped(17, random)] as const
  const wind = [wrapped(4, random), wrapped(9, random)] as const
  const mound = wrapped(4, random)
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [u, v] = [x / size, y / size]
      const phase = (RIPPLES * v + 3 * u + 1.5 * bend[0](u, v) + 0.75 * bend[1](u, v) + 0.22 * bend[2](u, v)) * Math.PI * 2
      // a crest leans the way of the wind: the wave pushed by its own height
      const ripple = Math.sin(phase + 0.55 * Math.sin(phase))
      const blown = Math.min(1, Math.max(0.12, 0.62 + 0.6 * wind[0](u, v) + 0.35 * wind[1](u, v)))
      out[y * size + x] = 0.3 * ripple * blown + 0.7 * mound(u, v) + 0.075 * (random() * 2 - 1)
    }
  return out
}

/** The height of a field of snow on a square that repeats with no seam: soft drifts, large and small and a surface a little uneven where it settled */
export function snowHeights(size: number, seed: number): Float32Array {
  const random = seeded(seed)
  const drifts = [3, 6, 13, 29, 61].map((cells) => wrapped(cells, random))
  const weights = [1.7, 1.15, 0.5, 0.16, 0.05]
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [u, v] = [x / size, y / size]
      let height = 0.018 * (random() * 2 - 1)
      for (const [n, drift] of drifts.entries()) height += weights[n]! * drift(u, v)
      out[y * size + x] = height
    }
  return out
}
