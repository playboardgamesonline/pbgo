// The ink of a motif: which pixels of a picture of the game's own make the motif laid tone on tone over a table. Pure, so it is tested here; `mat.ts` reads a picture's pixels and lays the result.

/**
 * How the motif is read from the picture:
 * - `gold`: the warm lines of a picture drawn in gold over a cool ground (a card back's gilding), the more red than blue the more ink
 * - `light`: the light parts of the picture (a lace cut out of a dark card), from `levels[0]` (none) to `levels[1]` (full)
 * - `dark`: the dark parts, the other way round
 * - `edges`: the fine detail of a painted picture, the light lines that stand out of their surroundings (an engraving, a damask printed on paper), with `levels` as for `light` over the difference
 * - `shade`: the dark detail that stands out of its surroundings, the other way round
 */
export type MotifInk = "gold" | "light" | "dark" | "edges" | "shade"

const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b
const ramp = (value: number, [low, high]: readonly [number, number]) => Math.max(0, Math.min(1, (value - low) / Math.max(1e-6, high - low)))

/** A box blur of a field of `width` by `height`, `radius` pixels round each, the edges clamped */
export function boxBlur(field: Float32Array, width: number, height: number, radius: number): Float32Array {
  const pass = (from: Float32Array, horizontal: boolean) => {
    const to = new Float32Array(from.length)
    const [outer, inner] = horizontal ? [height, width] : [width, height]
    for (let o = 0; o < outer; o++) {
      let sum = 0
      const at = (i: number) => {
        const c = Math.max(0, Math.min(inner - 1, i))
        return horizontal ? from[o * width + c]! : from[c * width + o]!
      }
      for (let i = -radius; i <= radius; i++) sum += at(i)
      for (let i = 0; i < inner; i++) {
        to[horizontal ? o * width + i : i * width + o] = sum / (radius * 2 + 1)
        sum += at(i + radius + 1) - at(i - radius)
      }
    }
    return to
  }
  return pass(pass(field, true), false)
}

/** The ink of each pixel of an RGBA picture of `width` by `height`, 0 to 1, read as `ink` says (`reach`: how far the surroundings of `edges` and `shade` go, as a share of the picture's smaller side); a pixel the picture leaves transparent has none */
export function motifInk(rgba: Uint8ClampedArray, width: number, height: number, ink: MotifInk, levels?: readonly [number, number], reach?: number): Float32Array {
  const count = width * height
  const out = new Float32Array(count)
  const lum = new Float32Array(count)
  for (let i = 0; i < count; i++) lum[i] = luma(rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!)
  const blurred = ink === "edges" || ink === "shade" ? boxBlur(lum, width, height, Math.max(2, Math.round(Math.min(width, height) * (reach ?? 1 / 60)))) : null
  for (let i = 0; i < count; i++) {
    const [r, b, a] = [rgba[i * 4]!, rgba[i * 4 + 2]!, rgba[i * 4 + 3]! / 255]
    let value: number
    switch (ink) {
      case "gold":
        value = ramp(r - b, levels ?? [20, 110])
        break
      case "light":
        value = ramp(lum[i]!, levels ?? [60, 160])
        break
      case "dark":
        value = 1 - ramp(lum[i]!, levels ?? [60, 160])
        break
      case "edges":
        value = ramp(lum[i]! - blurred![i]!, levels ?? [2, 30])
        break
      case "shade":
        value = ramp(blurred![i]! - lum[i]!, levels ?? [2, 30])
        break
    }
    out[i] = value * a
  }
  return out
}
