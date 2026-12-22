import { type MotifInk, motifInk } from "../table/motif-ink"
import { imageOf, type MatSource, sizeOf } from "../table/mat"

/**
 * A light that passes through a pattern of the game itself (the light `cutout` of an ambience): a picture of its Sanity project, most often the back of its cards, read as a plate cut out of card. The lace of Trio's back is a paper banner that hangs in the sun, the back of
 * Courtisans a stained glass window. The board gives it to its `Table` (`cutout`); no pattern is drawn here.
 */
export type Cutout = {
  /** The address of the picture, loaded only by a table whose light is `cutout`; null while the board does not know it */
  url: string | null
  /** Which pixels are the pattern, as for the motif of a table (`motifInk`), and the part of the picture that is read: x, y, width and height, 0 to 1 */
  ink: MotifInk
  levels?: readonly [number, number]
  crop?: readonly [number, number, number, number]
  /** How far the surroundings of `edges` and `shade` go, as a share of the picture's smaller side: wider than the lines of a painted pattern, for its shapes to come out whole */
  reach?: number
  /** What the light passes through: the pattern itself (`ink`), or what is around it (`ground`), the pattern being the paper or the lead that stops it */
  open: "ink" | "ground"
  /** `tile`: the pattern covers the whole table, `across` by `rows` copies to a plate that repeats. `row`: `across` copies side by side, `tall` of the plate high, `gap` of a copy's width apart, once on the table */
  layout: { kind: "tile"; across: number; rows: number } | { kind: "row"; across: number; tall: number; gap: number }
  /** For a row: whether the light also falls around the copies (paper hung in the open) or only through them (windows in a wall) */
  around?: boolean
  /** How much less light the dark parts of the picture let through, 0 to 1: the deep panes of a stained glass (0: all alike) */
  panes?: number
}

export const CUTOUT_SIZE = 512

export const cutoutRepeats = (cutout: Cutout) => cutout.layout.kind === "tile"

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** How many pixels of a plate of `size` one copy of the pattern takes, whose picture is `aspect` times as wide as it is high */
export function copySize({ layout }: Cutout, aspect: number, size: number): [number, number] {
  if (layout.kind === "tile") return [Math.round(size / layout.across), Math.round(size / layout.rows)]
  const tall = layout.tall * size
  return [Math.max(1, Math.round(tall * aspect)), Math.max(1, Math.round(tall))]
}

/** The light that passes through one copy, 0 to 1, from its pixels */
export function copyLight(rgba: Uint8ClampedArray, width: number, height: number, { ink, levels, reach, open, panes = 0 }: Cutout): Float32Array {
  const pattern = motifInk(rgba, width, height, ink, levels, reach)
  return pattern.map((value, i) => {
    const through = open === "ink" ? value : 1 - value
    if (panes === 0) return through
    const luma = (0.299 * rgba[i * 4]! + 0.587 * rgba[i * 4 + 1]! + 0.114 * rgba[i * 4 + 2]!) / 255
    return through * (1 - panes + panes * smooth(0.05, 0.6, luma))
  })
}

/** Lays the copies on a plate of `size`: dark all along its edge when it lies once on the table, so that no line shows where it ends */
export function layCutout(copy: Float32Array, width: number, height: number, { layout, around = false }: Cutout, size: number): Uint8Array {
  const plate = new Uint8Array(size * size)
  const step = layout.kind === "row" ? width * (1 + layout.gap) : width
  const left = layout.kind === "row" ? (size - (step * layout.across - width * layout.gap)) / 2 : 0
  const top = layout.kind === "row" ? (size - height) / 2 : 0
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let light: number
      if (layout.kind === "tile") {
        // copies are stretched to the nearest pixel, so that the last one ends where the plate does
        const x = Math.floor((((i * layout.across) / size) % 1) * width)
        const y = Math.floor((((j * layout.rows) / size) % 1) * height)
        light = copy[y * width + x]!
      } else {
        const n = Math.floor((i - left) / step)
        const x = Math.floor(i - left - n * step)
        const y = Math.floor(j - top)
        const inside = n >= 0 && n < layout.across && x < width && y >= 0 && y < height
        light = inside ? copy[y * width + x]! : around ? 1 : 0
        const u = Math.abs((i + 0.5) / size - 0.5) * 2
        const v = Math.abs((j + 0.5) / size - 0.5) * 2
        light *= around ? 1 - smooth(0.55, 0.98, Math.hypot(u, v)) : 1 - smooth(0.94, 0.99, Math.max(u, v))
      }
      plate[j * size + i] = Math.round(255 * light)
    }
  return plate
}

/** The plate of a cutout, painted once its picture is there; null until then */
export function cutoutPlate(cutout: Cutout, picture: MatSource | null, size = CUTOUT_SIZE): Uint8Array | null {
  const whole = picture && sizeOf(picture)
  if (!picture || !whole) return null
  const [x, y, w, h] = cutout.crop ?? [0, 0, 1, 1]
  const [width, height] = copySize(cutout, (w * whole[0]) / (h * whole[1]), size)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext("2d", { willReadFrequently: true })!
  g.imageSmoothingQuality = "high"
  g.drawImage(imageOf(picture), x * whole[0], y * whole[1], w * whole[0], h * whole[1], 0, 0, width, height)
  return layCutout(copyLight(g.getImageData(0, 0, width, height).data, width, height, cutout), width, height, cutout, size)
}
