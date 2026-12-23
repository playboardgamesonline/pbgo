// The numbers behind a table drawn in a matcap: the lit sphere it is painted from and the relief of its cloth, as pixels. Pure, so that they are tested without a canvas or a GPU.

import { weaveField } from "./cloth-field"
import { grainField, hexChannels } from "./grain-field"
import { metalHeights, plankHeights } from "./hard-field"

/** What the relief of a table is: a cloth (matted fibres, or a plain weave) or a hard table (a plate of metal, thick boards) */
export type ReliefKind = "grain" | "weave" | "metal" | "planks"

/** How a sphere is painted into a matcap from one colour: the colour where the light falls square, darker toward the edge, and a soft sheen where it glances back */
export type MatcapPaint = {
  /** `#rrggbb`: the colour of the material where the light falls square on it */
  color: string
  /** How much darker the material turns where it faces away from the light, 0 to 1 */
  shade: number
  /** How strong the sheen is, 0 to 1: the light the cloth sends back toward the eye, white added over the colour */
  sheen: number
  /** How tight the sheen is: a high number is a small, sharp highlight (a varnish), a low one a broad glow (a felt) */
  tightness: number
  /** Where the light comes from, in the frame of the screen (x to the right, y up, z toward the eye). Need not be of length 1 */
  light: { x: number; y: number; z: number }
}

const normalize = (x: number, y: number, z: number): [number, number, number] => {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

/**
 * The pixels (RGBA, 0 to 255, row by row from the top) of a matcap of `size` pixels square: a sphere seen head on, lit as `paint` says. Every pixel of the square is painted, the corners as the edge of the sphere, so that what samples past the circle never meets black.
 * A matcap is how a material looks for every way its surface can face the eye: a table drawn in it looks lit with no light in the scene, the same on every board.
 */
export function matcapPixels(size: number, paint: MatcapPaint): Uint8ClampedArray {
  const [r, g, b] = hexChannels(paint.color)
  const light = normalize(paint.light.x, paint.light.y, paint.light.z)
  // The half vector of the sheen: halfway between the light and the eye, which looks down the screen's z
  const half = normalize(light[0], light[1], light[2] + 1)
  const out = new Uint8ClampedArray(size * size * 4)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let u = ((px + 0.5) / size) * 2 - 1
      let v = 1 - ((py + 0.5) / size) * 2
      const reach = Math.hypot(u, v)
      if (reach > 1) {
        u /= reach
        v /= reach
      }
      const w = Math.sqrt(Math.max(0, 1 - u * u - v * v))
      const diffuse = Math.max(0, u * light[0] + v * light[1] + w * light[2])
      const lit = 1 - paint.shade + paint.shade * diffuse
      const glance = Math.max(0, u * half[0] + v * half[1] + w * half[2])
      const sheen = paint.sheen * glance ** paint.tightness * 255
      const o = (py * size + px) * 4
      out[o] = r * lit + sheen
      out[o + 1] = g * lit + sheen
      out[o + 2] = b * lit + sheen
      out[o + 3] = 255
    }
  }
  return out
}

/** The height of the cloth: the table's grain, softened over `soft` pixels each way so that a fibre is a few pixels wide and not one, wrapping at the edges so that it repeats with no seam. Between -1 and 1 */
export function reliefHeights(size: number, seed: number, soft: number, cloth: ReliefKind = "grain", threads = 32): Float32Array {
  if (cloth === "metal") return metalHeights(size, seed)
  if (cloth === "planks") return plankHeights(size)
  let field = cloth === "weave" ? weaveField(size, seed, threads) : grainField(size, seed)
  const radius = Math.max(0, Math.round(soft))
  if (radius === 0) return field
  // A box blur along the rows, then along the columns, each wrapping
  const span = radius * 2 + 1
  for (const along of ["row", "column"] as const) {
    const next = new Float32Array(size * size)
    for (let a = 0; a < size; a++) {
      for (let b = 0; b < size; b++) {
        let sum = 0
        for (let k = -radius; k <= radius; k++) {
          const c = (b + k + size) % size
          sum += along === "row" ? field[a * size + c]! : field[c * size + a]!
        }
        if (along === "row") next[a * size + b] = sum / span
        else next[b * size + a] = sum / span
      }
    }
    field = next
  }
  // Brought back to the full range, so that the depth of the relief does not depend on how soft it is
  let most = 0
  for (const h of field) most = Math.max(most, Math.abs(h))
  if (most > 0) for (let i = 0; i < field.length; i++) field[i] = field[i]! / most
  return field
}

/**
 * The pixels (RGBA, 0 to 255) of a normal map of `size` pixels square from heights (`reliefHeights`): each pixel the way the surface faces there, `x` to the right and `y` up in the picture, 128, 128, 255 being flat. The slopes wrap at the edges, so the map
 * repeats with no seam. `depth` is how steep a slope of the whole range of heights over one pixel is: the material's own `normalScale` deepens or flattens it after.
 */
export function normalPixels(heights: Float32Array, size: number, depth: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(size * size * 4)
  const at = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)]!
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Rows go down the picture and `y` of a normal map goes up it, so the slope along the rows is turned over
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5 * depth
      const dy = (at(x, y - 1) - at(x, y + 1)) * 0.5 * depth
      const [nx, ny, nz] = normalize(-dx, -dy, 1)
      const o = (y * size + x) * 4
      out[o] = (nx * 0.5 + 0.5) * 255
      out[o + 1] = (ny * 0.5 + 0.5) * 255
      out[o + 2] = (nz * 0.5 + 0.5) * 255
      out[o + 3] = 255
    }
  }
  return out
}

/**
 * The relief of a cloth lit flat, as gains around 1 for a `size` by `size` square that repeats with no seam: each pixel how much brighter (above 1) or darker (below 1) the cloth is there, lit from `light` (a direction in the plane of the picture, x to the
 * right and y down, and how high it stands, z), `strength` the most it moves. The picture of a table's fabric for a flat surface that cannot be lit, such as the end screen's card
 */
export function litRelief(heights: Float32Array, size: number, depth: number, light: { x: number; y: number; z: number }, strength: number): Float32Array {
  const out = new Float32Array(size * size)
  const [lx, ly, lz] = normalize(light.x, light.y, light.z)
  const at = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)]!
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5 * depth
      const dy = (at(x, y + 1) - at(x, y - 1)) * 0.5 * depth
      const [nx, ny, nz] = normalize(-dx, -dy, 1)
      // Lambert, against a flat cloth: 0 where the cloth is flat, more where a slope faces the light
      out[y * size + x] = 1 + (nx * lx + ny * ly + nz * lz - lz) * strength
    }
  }
  return out
}
