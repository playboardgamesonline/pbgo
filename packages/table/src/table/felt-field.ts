import { seeded } from "./grain-field"

// The numbers behind the felt of a table: pure, so that they are tested without a canvas. A felt is no noise: it is short fibres matted over one another, which catch the light on one side and shade the other, over a cloth whose colour is slightly uneven.
// So the fibres are laid as a relief, the relief is lit from one side, and what is baked into the picture of the table is that light, as a game bakes the light of a material into its texture when the light never moves.

export type FeltOptions = {
  /** How long a fibre is, in pixels of the repeat, about (default 14) */
  fibre?: number
  /** How many fibres lie on the cloth: 1 is a felt, less a thin cloth whose weave shows, more a thick wool (default 1) */
  density?: number
  /** How much the fibres lean one way, 0 (every way alike, a felt) to 1 (all brushed along `angle`, a baize) (default 0.35) */
  nap?: number
  /** The way the nap is brushed, in radians from the x axis (default 0.6) */
  angle?: number
  /** Where the light comes from, in radians from the x axis: the side of a fibre that faces it is lit and the other shaded (default -2.2, the far left of the table) */
  light?: number
  /** How much of the result is the slow unevenness of the cloth's colour, 0 to 1 (default 0.3): the rest is the fibres */
  mottle?: number
}

export const FELT_DEFAULTS = { fibre: 14, density: 1, nap: 0.35, angle: 0.6, light: -2.2, mottle: 0.3 } satisfies Required<FeltOptions>

/** Fibres for each pixel of the repeat at a density of 1: about one fibre for every eleven pixels, so that they overlap several deep, as a felt's do */
const FIBRES_PER_PIXEL = 0.09

/** A square of random values on a coarse grid, smoothly interpolated and wrapping at the edges, added into `out` with a weight */
function addClouds(out: Float32Array, size: number, cells: number, weight: number, random: () => number) {
  const grid = Array.from({ length: cells * cells }, () => random() * 2 - 1)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells
    const y0 = Math.floor(fy)
    const ty = smooth(fy - y0)
    const y1 = (y0 + 1) % cells
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells
      const x0 = Math.floor(fx)
      const tx = smooth(fx - x0)
      const x1 = (x0 + 1) % cells
      const top = grid[y0 * cells + x0]! * (1 - tx) + grid[y0 * cells + x1]! * tx
      const bottom = grid[y1 * cells + x0]! * (1 - tx) + grid[y1 * cells + x1]! * tx
      out[y * size + x]! += (top * (1 - ty) + bottom * ty) * weight
    }
  }
}

/**
 * The relief of a felt, `size` by `size`, row by row: each fibre a short, slightly curved line laid at a random place, its height added to the cloth where it passes, wrapping at the edges so that the square repeats with no seam. Softened once, so that a
 * fibre is a soft ridge and not a line of pixels.
 */
export function feltRelief(size: number, seed: number, options: FeltOptions = {}): Float32Array {
  const { fibre, density, nap, angle } = { ...FELT_DEFAULTS, ...options }
  const random = seeded(seed)
  const raw = new Float32Array(size * size)
  const count = Math.round(size * size * FIBRES_PER_PIXEL * density)
  const mask = size - 1
  const wraps = (size & mask) === 0
  const at = (n: number) => (wraps ? n & mask : ((n % size) + size) % size)
  for (let i = 0; i < count; i++) {
    let x = random() * size
    let y = random() * size
    // A fibre leans along the nap by `nap` and lies any way for the rest
    let heading = random() < nap ? angle + (random() - 0.5) * 0.9 : random() * Math.PI * 2
    const bend = (random() - 0.5) * 0.35
    const length = Math.max(2, Math.round(fibre * (0.4 + random() * 1.2)))
    const height = 0.35 + random() * 0.65
    for (let step = 0; step < length; step++) {
      // Thinner toward its two ends
      const body = Math.sin((Math.PI * (step + 0.5)) / length)
      const x0 = Math.floor(x)
      const y0 = Math.floor(y)
      const tx = x - x0
      const ty = y - y0
      const h = height * body
      raw[at(y0) * size + at(x0)]! += h * (1 - tx) * (1 - ty)
      raw[at(y0) * size + at(x0 + 1)]! += h * tx * (1 - ty)
      raw[at(y0 + 1) * size + at(x0)]! += h * (1 - tx) * ty
      raw[at(y0 + 1) * size + at(x0 + 1)]! += h * tx * ty
      x += Math.cos(heading)
      y += Math.sin(heading)
      heading += bend
    }
  }
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += raw[at(y + dy) * size + at(x + dx)]! * (dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1)
      out[y * size + x] = sum / 16
    }
  }
  return out
}

/**
 * The felt of a `size` by `size` square as numbers between -1 and 1, row by row, which move the colour of the cloth down or up: the relief of the fibres lit from one side (the slope of the relief along the light, so a fibre has a lit side and a shaded
 * one), the tips of the highest fibres a little lighter, as the fuzz of a felt is, and the slow unevenness of the cloth under it. It repeats with no seam.
 */
export function feltField(size: number, seed: number, options: FeltOptions = {}): Float32Array {
  const { light, mottle } = { ...FELT_DEFAULTS, ...options }
  const relief = feltRelief(size, seed, options)
  const lx = Math.cos(light)
  const ly = Math.sin(light)
  const at = (n: number) => ((n % size) + size) % size
  const lit = new Float32Array(size * size)
  let mean = 0
  for (let i = 0; i < relief.length; i++) mean += relief[i]!
  mean /= relief.length
  let spread = 0
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const slopeX = (relief[y * size + at(x + 1)]! - relief[y * size + at(x - 1)]!) / 2
      const slopeY = (relief[at(y + 1) * size + x]! - relief[at(y - 1) * size + x]!) / 2
      // What faces the light is lit, and the fuzz that stands above the cloth is a little lighter whichever way it faces
      const value = slopeX * lx + slopeY * ly + (relief[y * size + x]! - mean) * 0.25
      lit[y * size + x] = value
      spread += value * value
    }
  }
  // Brought to one spread whatever the density and the length of the fibres: two deviations fill the range
  const deviation = Math.sqrt(spread / lit.length) || 1
  const clouds = new Float32Array(size * size)
  const random = seeded(seed + 101)
  addClouds(clouds, size, 3, 0.6, random)
  addClouds(clouds, size, 7, 0.4, random)
  const out = new Float32Array(size * size)
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, (lit[i]! / (2.5 * deviation)) * (1 - mottle) + clouds[i]! * mottle))
  return out
}
