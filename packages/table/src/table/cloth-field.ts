// The numbers behind the table's velvet and woven cloth: pure, so that they are tested without a canvas.
import { seeded } from "./grain-field"

/** Smooth random values between -1 and 1 on a `cells` by `cells` grid that wraps, read anywhere in [0, 1): the slow folds of a cloth, with no speckle */
function folds(cells: number, seed: number): (x: number, y: number) => number {
  const random = seeded(seed)
  const grid = Array.from({ length: cells * cells }, () => random() * 2 - 1)
  const at = (i: number, j: number) => grid[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)]!
  const ease = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const [fx, fy] = [x * cells, y * cells]
    const [i, j] = [Math.floor(fx), Math.floor(fy)]
    const [u, v] = [ease(fx - i), ease(fy - j)]
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u
    const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u
    return top + (bottom - top) * v
  }
}

/**
 * A velvet, as numbers between -1 and 1 for a `size` by `size` square, row by row: the pile of the cloth catches the light where it is brushed one way and goes dark where it is brushed the other, in broad soft patches (`patches` across one repeat, default 3)
 * with smaller ones over them. It has no grain, and it repeats with no seam
 */
export function velvetField(size: number, seed: number, patches = 3): Float32Array {
  const broad = folds(Math.max(1, Math.round(patches)), seed)
  const fine = folds(Math.max(2, Math.round(patches * 2.4)), seed + 18)
  const field = new Float32Array(size * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) field[y * size + x] = Math.max(-1, Math.min(1, broad(x / size, y / size) * 0.75 + fine(x / size, y / size) * 0.35))
  return field
}

/**
 * A woven cloth, as numbers between -1 and 1 for a `size` by `size` square, row by row: a plain weave of `threads` threads across one repeat each way (default 96), every thread round, going over one and under the next, and no two quite alike, as in a linen.
 * It repeats with no seam: the threads are a whole number
 */
export function weaveField(size: number, seed: number, threads = 96): Float32Array {
  const count = Math.max(2, Math.round(threads / 2) * 2)
  const random = seeded(seed)
  const warp = Array.from({ length: count }, () => random() * 2 - 1)
  const weft = Array.from({ length: count }, () => random() * 2 - 1)
  const field = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = (y * count) / size
    const j = Math.floor(v)
    const fv = v - j
    for (let x = 0; x < size; x++) {
      const u = (x * count) / size
      const i = Math.floor(u)
      const fu = u - i
      const over = (i + j) % 2 === 0
      // The thread on top is round across its width and rises where it crosses the one under it
      const [across, along] = over ? [fu, fv] : [fv, fu]
      const height = Math.sin(Math.PI * across) * (0.55 + 0.45 * Math.sin(Math.PI * along))
      const own = (over ? warp[i]! : weft[j]!) * 0.25
      field[y * size + x] = Math.max(-1, Math.min(1, height * 2 - 1.1 + own))
    }
  }
  return field
}
