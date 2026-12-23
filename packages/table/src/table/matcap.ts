import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, type Texture } from "three"
import type { MatSource } from "./mat"
import { type MatcapPaint, matcapPixels, normalPixels, type ReliefKind, reliefHeights } from "./matcap-field"

// A table drawn as a material: a matcap (a sphere that shows how the material looks for every way it faces the eye) and the relief of a cloth (a normal map), both painted in code from the table's own colour, or a matcap a game brings. The numbers behind
// them are pure and tested in `matcap-field.ts`; the textures are made in the browser only, once for each table.

/** A table drawn in a matcap. Every number has a default (`MATCAP_DEFAULTS`), so `{}` is a felt of the table's own colour */
export type SurfaceMatcap = {
  /** A matcap of the game's own: a picture of a lit sphere, square. Without one the sphere is painted from the table's colour with the numbers below */
  picture?: MatSource
  /** How much darker the cloth turns where it faces away from the light, 0 to 1 */
  shade?: number
  /** How strong the sheen of the cloth is, 0 to 1: low, or the table outshines the cards */
  sheen?: number
  /** How tight the sheen is: high for a varnish, low for a felt */
  tightness?: number
  /** Where the light comes from, in the frame of the screen (x to the right, y up, z toward the eye) */
  light?: MatcapPaint["light"]
  /** How deep the relief of the cloth is, 0 (flat) to about 2 */
  relief?: number
  /** World units one repeat of the relief covers */
  weave?: number
  /** How many pixels a fibre of the relief is softened over: 0 is a fine sand, 2 or 3 a thick felt */
  soft?: number
  /** The seed of the relief: another seed is another cloth of the same kind */
  seed?: number
  /** What the relief is (`metal`, a brushed plate with a few dents, and `planks`, thick boards in step with the `wood` layer of `PLANKS`, are hard tables): `grain`, matted fibres (a felt, or a velvet when soft), `plush`, a velvet laid over something soft, in broad swells and a few long folds, or `weave`, the threads of a plain weave going over and under one another */
  cloth?: ReliefKind
  /** Threads across one repeat of the relief, for a `weave` */
  threads?: number
  /** The sphere painted in a neutral white instead of the table's colour, so that the colour, and the motif, come from the baked layers alone and the material only lights them: the colour on screen stays the settings' */
  neutral?: boolean
}

/** What a matcap table is unless told otherwise: a dark felt lit from the far side of the table, a broad, faint sheen and a fine relief */
export const MATCAP_DEFAULTS = {
  shade: 0.5,
  sheen: 0.03,
  tightness: 4,
  light: { x: -0.35, y: 0.95, z: 0.2 },
  relief: 0.6,
  weave: 1.5,
  soft: 1,
  seed: 11,
  cloth: "grain",
  threads: 32,
  neutral: false,
} satisfies Required<Omit<SurfaceMatcap, "picture">>

/** Pixels across a painted matcap: a smooth sphere, so a few hundred are plenty */
export const MATCAP_SIZE = 256

/** Pixels across one repeat of the relief */
export const RELIEF_SIZE = 512

/** The same for a hard table or a laid velvet, whose repeat covers a good part of the board */
const HARD_SIZE = 1024

/** How steep the relief is baked: the material's `normalScale`, which is `relief`, scales it after */
const RELIEF_DEPTH = 3

/** The rows of a picture painted from the top, turned over for a data texture, whose first row is the bottom of the picture */
function fromBottom(pixels: Uint8ClampedArray, size: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(pixels.length)
  const row = size * 4
  for (let y = 0; y < size; y++) out.set(pixels.subarray(y * row, (y + 1) * row), (size - 1 - y) * row)
  return out
}

/** The matcap of a table: the game's own picture, or a sphere painted from `paint`. The caller disposes of it */
export function matcapTexture(own: MatSource | undefined, paint: MatcapPaint): Texture {
  if (own) {
    if ("isTexture" in own) {
      const copy = own.clone()
      copy.colorSpace = SRGBColorSpace
      copy.needsUpdate = true
      return copy
    }
    const texture = new CanvasTexture(own as HTMLCanvasElement)
    texture.colorSpace = SRGBColorSpace
    return texture
  }
  // Painted on a canvas, as the kit's other pictures are: a canvas texture in sRGB is read back in the colours it was painted in
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = MATCAP_SIZE
  const ctx = canvas.getContext("2d")!
  const image = ctx.createImageData(MATCAP_SIZE, MATCAP_SIZE)
  image.data.set(matcapPixels(MATCAP_SIZE, paint))
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** The relief of a cloth as a normal map that repeats with no seam, `repeats` times across the plane it is laid on. The caller disposes of it */
export function reliefTexture(seed: number, soft: number, repeats: number, cloth: ReliefKind = "grain", threads = 32): DataTexture {
  const size = cloth === "metal" || cloth === "planks" || cloth === "plush" ? HARD_SIZE : RELIEF_SIZE
  const pixels = fromBottom(normalPixels(reliefHeights(size, seed, soft, cloth, threads), size, RELIEF_DEPTH), size)
  const texture = new DataTexture(pixels, size, size, RGBAFormat)
  texture.colorSpace = NoColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = 8
  texture.repeat.set(repeats, repeats)
  texture.needsUpdate = true
  return texture
}
