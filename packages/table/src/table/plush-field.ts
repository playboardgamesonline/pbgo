import { seeded } from "./grain-field"

// The relief of a velvet laid over something soft, as a bedspread or the top of a cushion is. Pure, so that it is tested without a canvas.

/** A smooth noise on a square that repeats with no seam, -1 to 1: `cells` waves across it */
function waves(cells: number, random: () => number) {
  const knots = Float32Array.from({ length: cells * cells }, () => random() * 2 - 1)
  const at = (i: number, j: number) => knots[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)]!
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  return (u: number, v: number) => {
    const [x, y] = [u * cells, v * cells]
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const [s, t] = [ease(x - i), ease(y - j)]
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
  }
}

/** The height of a laid velvet on a `size` by `size` square that repeats with no seam: broad swells where the cloth lies over what is soft, a few long folds that run into one another, round on top and closer at their foot, and the nap of the pile, brushed unevenly */
export function plushHeights(size: number, seed: number): Float32Array {
  const random = seeded(seed)
  const [swell, bendX, bendY, fold, small, nap] = [waves(3, random), waves(4, random), waves(4, random), waves(5, random), waves(11, random), waves(Math.max(12, Math.round(size / 5)), random)]
  // a height is in pixels of the square, so that the cloth is as steep whatever the size it is made at
  const scale = size / 1024
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [u, v] = [x / size, y / size]
      const [bu, bv] = [u + 0.09 * bendX(u, v), v + 0.09 * bendY(u, v)]
      const crest = Math.sqrt(fold(bu, bv) ** 2 + 0.006)
      out[y * size + x] = scale * (9 * swell(u, v) + 11 * crest + 1.6 * small(bu, bv)) + 0.05 * nap(u, v)
    }
  return out
}
