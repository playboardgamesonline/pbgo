import { CanvasTexture, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from "three"
import { useEffect, useState } from "react"
import { velvetField, weaveField } from "./cloth-field"
import { type FeltOptions, feltField } from "./felt-field"
import { grainField, seeded } from "./grain-field"
import { type WearOptions, wearField } from "./wear-field"
import { WOOD_SEED, type WoodOptions, woodField } from "./wood-field"
import { type MotifInk, motifInk } from "./motif-ink"
import { DRAPE_PASSES, drapeFolds } from "./drape"
import { latticeLines, mosaicAt, mosaicPoints } from "./mat-field"

// The mat of a table as data. A game says its colour and what lies on it, layer by layer, from the bottom up; the table bakes that once into the seamless picture that repeats over the whole table (`Surface`). The numbers behind each layer are pure and
// tested in `mat-field.ts`; the painting is a canvas, so it is done in the browser only, once for each mat.

/** How a layer is laid over what lies below it. The names are those of CSS's `mix-blend-mode`: `multiply` tints what is below with the layer and darkens it, `screen` lightens it, `overlay` and `soft-light` deepen the darks and the lights of what is below by the layer's, and `normal` covers it */
export const BLENDS = ["normal", "multiply", "screen", "overlay", "soft-light", "hard-light", "lighten", "darken"] as const
export type Blend = (typeof BLENDS)[number]

/** The name a canvas gives a blend: `normal` is `source-over` and the others keep their name */
export function compositeOf(blend: Blend): GlobalCompositeOperation {
  return blend === "normal" ? "source-over" : blend
}

/** What a game draws a picture from: a texture it loaded, or an image, a bitmap or a canvas */
export type MatSource = Texture | CanvasImageSource

type Laid = {
  /** How the layer is laid over what lies below it (default `normal`). A layer that changes what is below it in place, the mosaic and the grain, takes none */
  blend?: Blend
  /** How strongly, 0 to 1 (default 1): the share of the layer that is laid, or for the mosaic and the grain how strong the effect is */
  opacity?: number
}

/** One layer of a mat. The table starts as its colour and each layer is laid over what is below it, in order. Every layer must repeat with no seam: the table is one repeat of the mat over and over */
export type MatLayer =
  /** A flat colour over everything below: with `multiply` it tints it, with `screen` it lightens it */
  | ({ kind: "fill"; color: string } & Laid)
  /** Thin lines that cross at an angle, as a printed playing mat has: a lattice of diamonds, `diamonds` across one repeat. Keep `line` close to the colour of the mat: a lattice that is seen is too loud for a table */
  | ({ kind: "lattice"; line: string; diamonds?: number; width?: number } & Laid)
  /** Straight lines across and down, dashed, as the squares of a sea chart: `cells` squares across one repeat (default 4), `dash` the share of a dash's period that is drawn (default 0.5, 1 for plain lines), `dashes` across a square (default 8). Keep `line` close to the colour of the mat */
  | ({ kind: "grid"; line: string; cells?: number; dash?: number; dashes?: number; width?: number } & Laid)
  /** A picture of the game's own: wood, stone, leather, cloth. It must repeat with no seam, and it is drawn `repeat` times across one repeat of the mat (default 1) */
  | ({ kind: "picture"; picture: MatSource; repeat?: number } & Laid)
  /** A cracked-glass mosaic: `cells` across one repeat (default 9), each cell a hair lighter or darker than what is below (`shade`) and a fine light crack along every border (`crack`), with a fine grain over it all (`grain`), each a share of the colour. Low, so that it reads as a surface and not as a pattern */
  | { kind: "mosaic"; cells?: number; shade?: number; crack?: number; grain?: number; seed?: number; opacity?: number }
  /** A felt-like grain: a fine speckle and a slow mottling that move the colour up or down, `strength` 0 to 1 (default 0.5, the finest speckle moving a dark colour by about 6 % of the range). A table need not have one */
  | { kind: "grain"; strength?: number; seed?: number; opacity?: number }
  /** A felt: fibres matted over one another and lit from one side, over a cloth whose colour is slightly uneven (`FeltOptions`). `strength` 0 to 1 is how deep it reads (default 0.5, a fibre moving the colour by about a sixth of itself). With `hue` the light a lit fibre adds is the cloth's own hue instead of a plain grey, so a deep felt on a dark, saturated cloth keeps its colour. The cloth of a card table: bake it at 1024 pixels or more, so that a fibre is finer than a letter of a card */
  | ({ kind: "felt"; strength?: number; seed?: number; opacity?: number; hue?: boolean } & FeltOptions)
  /** A velvet: the pile catches the light in broad soft patches and goes dark between them, `patches` across one repeat (default 3), with no grain. `strength` 0 to 1 is how far the colour moves (default 0.5). Lay a fine `felt` over it for the pile seen up close */
  | { kind: "velvet"; strength?: number; patches?: number; seed?: number; opacity?: number }
  /** A woven cloth: a plain weave of round threads that go over and under one another, `threads` across one repeat (default 96), as a linen. `strength` 0 to 1 is how deep it reads (default 0.5). Bake it at 1024 pixels or more, so that a thread is several pixels wide */
  | { kind: "weave"; strength?: number; threads?: number; seed?: number; opacity?: number }
  /** Wooden boards (`WoodOptions`): rows of planks across the repeat, their joints staggered, each board a hair lighter or darker than the next, with its growth lines, fine fibres along it and a thin dark seam. Clean: no knot, no stain, no scratch. `strength` 0 to 1 is how deep it reads (default 0.5). The colour of the mat is the wood's: bake it at 1024 pixels or more */
  | ({ kind: "wood"; strength?: number; seed?: number; opacity?: number } & WoodOptions)
  /** Fans laid in rows of scales, each a half disc cut in five, as the fan of the cards of a game drawn in lines: `across` fans in one repeat (default 10), `line` their colour. Keep `line` close to the colour of the mat and `opacity` low: a motif that is seen is too loud for a table. `accent` is the colour of a few of them, one in five, spread evenly */
  | ({ kind: "fans"; line: string; accent?: string; across?: number; width?: number } & Laid)
  /**
   * The folds of a cloth that hangs, as an illustrator draws them: long soft bands of light (`light`) that run down the repeat and thin away, dark hollows beside them (`dark`) and a few fine strokes of the pen (`line`), `folds` of them across one repeat
   * (default 9). The cloth stays flat: it is a drawing on the table, not a relief
   */
  | ({ kind: "drape"; light: string; dark: string; line: string; folds?: number; seed?: number } & Laid)
  /** Targets in a quincunx, each a ring, a finer ring inside it and a dot at its centre, as the rings of a game's art: `across` targets in one repeat (default 8), `line` their colour. Keep `line` close to the colour of the mat and `opacity` low */
  | ({ kind: "rings"; line: string; across?: number; width?: number } & Laid)
  /** The wear of a table that has been played on: fine light scuffs, soft smudges and a faint ring, placed at random and never a pattern (`WearOptions`). `strength` 0 to 1 (default 0.5). It moves the colour, never the light of the table. Bake it large, with a big `tile`, so that no mark is seen twice */
  | ({ kind: "wear"; strength?: number; seed?: number; opacity?: number } & WearOptions)
  /**
   * A motif cut out of a picture of the game's own (a card back's gilding, the lace of a back, the damask of the game's mat), laid tone on tone: the part of the picture in `crop` (shares of its width and height, default all of it) read as `ink` says
   * (`MotifInk`) and painted in `line`, `across` copies across one repeat (default 4) in rows, each row slid by `drop` of a copy (default 0.5). With `colours` the picture keeps its own colours and its own transparency instead (a burst of fireworks), and a list of
   * pictures takes them in turn. `rows` sets how many rows a repeat has (an even number; by default as many as keep a cell the crop's shape) and `offset` moves every copy by shares of its cell, so that a motif can sit in the diamonds of a `lattice` of
   * as many diamonds as it has copies across (`rows` twice that, `offset` [0, -0.5]). Keep `line` close to the colour of the mat and `opacity` low: a motif that is seen is too loud for a table. A picture that is not in yet lays nothing
   */
  | ({ kind: "motif"; picture: MatSource | readonly MatSource[]; line?: string; ink?: MotifInk; levels?: readonly [number, number]; crop?: readonly [number, number, number, number]; across?: number; drop?: number; scale?: number; colours?: boolean; scatter?: MotifScatter; rows?: number; offset?: readonly [number, number] } & Laid)

/**
 * How the copies of a motif are strewn instead of lying on a grid, each drawn at random and the same for the same `seed`: moved off its place by up to `jitter` of a cell (0 to 1), sized between `sizes` of its cell, turned by up to `spin` radians
 * either way, and a share `gaps` of the cells left empty, so that the spacing is never even
 */
export type MotifScatter = { jitter?: number; sizes?: readonly [number, number]; spin?: number; gaps?: number; seed?: number }

/** Pixels across the picture a mat is baked to unless told otherwise: one repeat of the mat */
export const MAT_SIZE = 512

/**
 * The fabric of the platform's tables for a board that lays its own pool of light, as the part of a `Surface` that draws it: the fine, even weave of every game's table (`TABLE_WEAVE`, the owner, 2026-12-15: no felt fibres, no hairs), one repeat every
 * four world units. A game spreads it into its surface and keeps its own colour and pool of light
 */
export const FELT_MAT: { layers: readonly MatLayer[]; resolution: number; tile: number } = { layers: [{ kind: "weave", strength: 0.22, threads: 120 }], resolution: 1024, tile: 4 }

/** How much of its colour a fibre moves the cloth by at a strength of 1, and the light, of 255, it adds to what is lit */
const FELT_DEPTH = 0.7
const FELT_LIFT = 14

/** How much of its colour a velvet or a weave moves the cloth by at a strength of 1 */
const CLOTH_DEPTH = 0.5

const clamp = (n: number) => Math.min(1, Math.max(0, n))

/** A light of `lift` (of 255) in the hue of the colour (`r`, `g`, `b`): each channel takes its share of the brightest, so the light is as bright on that one and the colour keeps its saturation */
export function hueLift(r: number, g: number, b: number, lift: number): [number, number, number] {
  const top = Math.max(r, g, b)
  if (top <= 0) return [lift, lift, lift]
  return [(lift * r) / top, (lift * g) / top, (lift * b) / top]
}

let nextId = 1
const ids = new WeakMap<object, number>()

/** What tells one picture from another in a `matKey`: a texture's own id, else a number for the object, the same for the same object */
function pictureId(picture: object): string {
  if ("uuid" in picture && typeof picture.uuid === "string") return picture.uuid
  let id = ids.get(picture)
  if (id === undefined) {
    id = nextId++
    ids.set(picture, id)
  }
  return `#${id}`
}

/** A string that is the same for the same mat and different for another, which a table keys its baked picture by: a game may make its `layers` again on every render and the picture is made again only when they changed */
export function matKey(color: string, layers: readonly MatLayer[], size: number = MAT_SIZE): string {
  const keyed = (layer: MatLayer) => {
    if (layer.kind === "picture") return { ...layer, picture: pictureId(layer.picture) }
    if (layer.kind === "motif") return { ...layer, picture: picturesOf(layer.picture).map((picture) => `${pictureId(picture)}:${loaded(picture) ? 1 : 0}`) }
    return layer
  }
  return JSON.stringify([color, size, layers.map(keyed)])
}

/** The picture a source is: a texture's own, or the source itself */
const imageOf = (picture: MatSource): CanvasImageSource => ("isTexture" in picture ? (picture.image as CanvasImageSource) : picture)

const picturesOf = (picture: MatSource | readonly MatSource[]): readonly MatSource[] => (Array.isArray(picture) ? picture : [picture as MatSource])

/** The size of a picture, or nothing while it is not in */
function sizeOf(picture: MatSource): [number, number] | null {
  const image = imageOf(picture) as { naturalWidth?: number; width?: number | { baseVal: { value: number } }; height?: number | { baseVal: { value: number } } } | undefined
  if (!image) return null
  const width = image.naturalWidth || (typeof image.width === "number" ? image.width : 0)
  const height = (image as { naturalHeight?: number }).naturalHeight || (typeof image.height === "number" ? image.height : 0)
  return width > 0 && height > 0 ? [width, height] : null
}
const loaded = (picture: MatSource) => sizeOf(picture) !== null

/** One copy of a motif: the picture's crop, at `width` by `height` pixels, as the motif's ink in its line colour (or its own colours) */
function motifCopy(picture: MatSource, layer: Extract<MatLayer, { kind: "motif" }>, width: number, height: number): HTMLCanvasElement | null {
  const size = sizeOf(picture)
  if (!size) return null
  const [x, y, w, h] = layer.crop ?? [0, 0, 1, 1]
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const g = canvas.getContext("2d", { willReadFrequently: true })!
  g.drawImage(imageOf(picture), x * size[0], y * size[1], w * size[0], h * size[1], 0, 0, canvas.width, canvas.height)
  if (layer.colours) return canvas
  const image = g.getImageData(0, 0, canvas.width, canvas.height)
  const ink = motifInk(image.data, canvas.width, canvas.height, layer.ink ?? "light", layer.levels)
  const [r, gr, b] = rgbOf(layer.line ?? "#ffffff")
  for (let i = 0; i < ink.length; i++) {
    image.data[i * 4] = r
    image.data[i * 4 + 1] = gr
    image.data[i * 4 + 2] = b
    image.data[i * 4 + 3] = Math.round(ink[i]! * 255)
  }
  g.putImageData(image, 0, 0)
  return canvas
}

const rgbOf = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "")
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
}

/** Lays what `draw` paints over the canvas with the layer's blend and opacity */
function laid(ctx: CanvasRenderingContext2D, { blend = "normal", opacity = 1 }: Laid, draw: () => void) {
  ctx.save()
  ctx.globalAlpha = clamp(opacity)
  ctx.globalCompositeOperation = compositeOf(blend)
  draw()
  ctx.restore()
}

/** A canvas of the repeat's size, for what must be painted whole before it is laid, so that the crossings of a lattice's lines are not blended twice */
function scratch(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  return [canvas, canvas.getContext("2d")!]
}

function paint(ctx: CanvasRenderingContext2D, size: number, layer: MatLayer) {
  switch (layer.kind) {
    case "fill":
      laid(ctx, layer, () => {
        ctx.fillStyle = layer.color
        ctx.fillRect(0, 0, size, size)
      })
      return
    case "grid": {
      const [canvas, lines] = scratch(size)
      const cells = Math.max(1, Math.round(layer.cells ?? 4))
      const step = size / cells
      const period = step / Math.max(1, Math.round(layer.dashes ?? 8))
      lines.strokeStyle = layer.line
      lines.lineWidth = layer.width ?? 2
      lines.setLineDash([period * (layer.dash ?? 0.5), period * (1 - (layer.dash ?? 0.5))])
      for (let k = 0; k < cells; k++) {
        const at = k * step + step / 2
        lines.beginPath()
        lines.moveTo(0, at)
        lines.lineTo(size, at)
        lines.moveTo(at, 0)
        lines.lineTo(at, size)
        lines.stroke()
      }
      laid(ctx, layer, () => ctx.drawImage(canvas, 0, 0))
      return
    }
    case "lattice": {
      const [canvas, lines] = scratch(size)
      lines.strokeStyle = layer.line
      lines.lineWidth = layer.width ?? 2
      for (const { from, to } of latticeLines(size, layer.diamonds ?? 3)) {
        lines.beginPath()
        lines.moveTo(from[0], from[1])
        lines.lineTo(to[0], to[1])
        lines.stroke()
      }
      laid(ctx, layer, () => ctx.drawImage(canvas, 0, 0))
      return
    }
    case "picture": {
      const times = Math.max(1, Math.round(layer.repeat ?? 1))
      const source = imageOf(layer.picture)
      const step = size / times
      laid(ctx, layer, () => {
        for (let i = 0; i < times; i++) for (let j = 0; j < times; j++) ctx.drawImage(source, i * step, j * step, step, step)
      })
      return
    }
    case "mosaic": {
      const cells = Math.max(1, Math.round(layer.cells ?? 9))
      const [shade, crack, grain] = [layer.shade ?? 0.05, layer.crack ?? 0.06, layer.grain ?? 0]
      const amount = clamp(layer.opacity ?? 1)
      const seed = layer.seed ?? 20_240_101
      const points = mosaicPoints(cells, seed)
      const random = seeded(seed + 1)
      const image = ctx.getImageData(0, 0, size, size)
      for (let py = 0; py < size; py++) {
        for (let px = 0; px < size; px++) {
          const field = mosaicAt(points, cells, px / size, py / size)
          const lift = 1 + (field.shade * shade + (random() * 2 - 1) * grain) * amount
          const light = field.crack * crack * 255 * amount
          const o = (py * size + px) * 4
          image.data[o] = Math.min(255, image.data[o]! * lift + light)
          image.data[o + 1] = Math.min(255, image.data[o + 1]! * lift + light)
          image.data[o + 2] = Math.min(255, image.data[o + 2]! * lift + light)
        }
      }
      ctx.putImageData(image, 0, 0)
      return
    }
    case "felt": {
      const { kind: _kind, strength = 0.5, seed = 7, opacity = 1, hue = false, ...options } = layer
      const field = feltField(size, seed, options)
      const depth = strength * clamp(opacity) * FELT_DEPTH
      const image = ctx.getImageData(0, 0, size, size)
      for (let i = 0; i < size * size; i++) {
        // The cloth is lit and shaded as a share of its own colour, so a dark felt stays dark and keeps its hue, with a hair of light on what is lit, which a very dark cloth needs to show at all: plain, or of the cloth's own hue (`hue`)
        const value = field[i]!
        const gain = 1 + value * depth
        const lift = Math.max(0, value) * depth * FELT_LIFT
        const o = i * 4
        const [r, g, b] = [image.data[o]!, image.data[o + 1]!, image.data[o + 2]!]
        const [lr, lg, lb] = hue ? hueLift(r, g, b, lift) : [lift, lift, lift]
        image.data[o] = r * gain + lr
        image.data[o + 1] = g * gain + lg
        image.data[o + 2] = b * gain + lb
      }
      ctx.putImageData(image, 0, 0)
      return
    }
    case "velvet":
    case "weave": {
      const field = layer.kind === "velvet" ? velvetField(size, layer.seed ?? 11, layer.patches) : weaveField(size, layer.seed ?? 5, layer.threads)
      const depth = (layer.strength ?? 0.5) * clamp(layer.opacity ?? 1) * CLOTH_DEPTH
      const image = ctx.getImageData(0, 0, size, size)
      for (let i = 0; i < size * size; i++) {
        const value = field[i]!
        const gain = 1 + value * depth
        const lift = Math.max(0, value) * depth * FELT_LIFT
        const o = i * 4
        image.data[o] = image.data[o]! * gain + lift
        image.data[o + 1] = image.data[o + 1]! * gain + lift
        image.data[o + 2] = image.data[o + 2]! * gain + lift
      }
      ctx.putImageData(image, 0, 0)
      return
    }
    case "wood": {
      const { kind: _kind, strength = 0.5, seed = WOOD_SEED, opacity = 1, ...options } = layer
      const field = woodField(size, seed, options)
      const depth = strength * clamp(opacity) * CLOTH_DEPTH
      const image = ctx.getImageData(0, 0, size, size)
      for (let i = 0; i < size * size; i++) {
        const value = field[i]!
        // A share of the wood's own colour, and a hair of light in its hue on the light boards, so a dark wood keeps its warmth
        const gain = 1 + value * depth
        const o = i * 4
        const [r, g, b] = [image.data[o]!, image.data[o + 1]!, image.data[o + 2]!]
        const [lr, lg, lb] = hueLift(r, g, b, Math.max(0, value) * depth * FELT_LIFT)
        image.data[o] = r * gain + lr
        image.data[o + 1] = g * gain + lg
        image.data[o + 2] = b * gain + lb
      }
      ctx.putImageData(image, 0, 0)
      return
    }
    case "fans": {
      const [canvas, fans] = scratch(size)
      const across = layer.across ?? 10
      const radius = size / across / 2
      const rows = Math.round(size / (radius * 0.9))
      const k = size / 2048
      fans.lineCap = "round"
      const fan = (x: number, y: number, color: string) => {
        fans.strokeStyle = fans.fillStyle = color
        fans.lineWidth = (layer.width ?? 5) * k
        fans.beginPath()
        fans.moveTo(x - radius, y)
        fans.arc(x, y, radius, Math.PI, Math.PI * 2)
        fans.closePath()
        fans.stroke()
        fans.lineWidth = (layer.width ?? 5) * 0.8 * k
        for (let i = 1; i < 5; i++) {
          const a = Math.PI + (i * Math.PI) / 5
          fans.beginPath()
          fans.moveTo(x, y)
          fans.lineTo(x + radius * Math.cos(a), y + radius * Math.sin(a))
          fans.stroke()
        }
        fans.beginPath()
        fans.arc(x, y, radius * 0.18, 0, Math.PI * 2)
        fans.fill()
      }
      // Each fan is drawn again a repeat away on every side, so that one that crosses an edge comes back on the other and the mat has no seam
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < across; col++) {
          const x = (col + (row % 2) * 0.5) * radius * 2 + radius
          const y = ((row + 1) * size) / rows
          const color = layer.accent && (col + row * 2) % 5 === 0 ? layer.accent : layer.line
          for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) fan(x + dx, y + dy, color)
        }
      }
      laid(ctx, layer, () => ctx.drawImage(canvas, 0, 0))
      return
    }
    case "drape": {
      const [canvas, cloth] = scratch(size)
      cloth.lineCap = "round"
      for (const fold of drapeFolds(layer.folds ?? 9, layer.seed ?? 4)) {
        const color = fold.kind === "light" ? layer.light : fold.kind === "dark" ? layer.dark : layer.line
        const [r, g, b] = rgbOf(color)
        for (const dx of [-size, 0, size])
          for (const dy of [-size, 0, size]) {
            const at = ({ x, y }: { x: number; y: number }) => [x * size + dx, y * size + dy] as const
            const [a, c, d, e] = fold.spine.map(at) as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]]
            const fade = cloth.createLinearGradient(0, a[1], 0, e[1])
            fade.addColorStop(0, `rgba(${r},${g},${b},0)`)
            fade.addColorStop(0.35, `rgba(${r},${g},${b},${fold.strength})`)
            fade.addColorStop(1, `rgba(${r},${g},${b},0)`)
            cloth.strokeStyle = fade
            // A soft band is the same stroke laid wider and wider, each pass faint: a blur that every browser draws alike
            const passes = fold.kind === "line" ? 1 : DRAPE_PASSES
            for (let k = 1; k <= passes; k++) {
              cloth.globalAlpha = 1 / passes
              cloth.lineWidth = fold.width * size * (k / passes)
              cloth.beginPath()
              cloth.moveTo(...a)
              cloth.bezierCurveTo(...c, ...d, ...e)
              cloth.stroke()
            }
          }
      }
      laid(ctx, layer, () => ctx.drawImage(canvas, 0, 0))
      return
    }
    case "rings": {
      const [canvas, rings] = scratch(size)
      const across = Math.max(1, Math.round(layer.across ?? 8))
      const step = size / across
      // As many rows as keep the rows about seven eighths of a column apart, an even number so that the quincunx repeats with no seam
      const rows = Math.max(2, 2 * Math.round((size / (step * 0.875)) / 2))
      const rowStep = size / rows
      const radius = step / 4
      const k = size / 2048
      rings.strokeStyle = rings.fillStyle = layer.line
      const target = (x: number, y: number) => {
        rings.lineWidth = (layer.width ?? 5) * k
        rings.beginPath()
        rings.arc(x, y, radius, 0, Math.PI * 2)
        rings.stroke()
        rings.lineWidth = (layer.width ?? 5) * 0.5 * k
        rings.beginPath()
        rings.arc(x, y, radius * 0.65, 0, Math.PI * 2)
        rings.stroke()
        rings.beginPath()
        rings.arc(x, y, radius * 0.15, 0, Math.PI * 2)
        rings.fill()
      }
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < across; col++) {
          const x = (col + (row % 2) * 0.5) * step + step / 2
          const y = row * rowStep + rowStep / 2
          for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) target(x + dx, y + dy)
        }
      }
      laid(ctx, layer, () => ctx.drawImage(canvas, 0, 0))
      return
    }
    case "motif": {
      const pictures = picturesOf(layer.picture)
      const first = pictures.map(sizeOf).find((s) => s !== null)
      if (!first) return
      const [, , w, h] = layer.crop ?? [0, 0, 1, 1]
      const across = Math.max(1, Math.round(layer.across ?? 4))
      const cell = size / across
      const aspect = (h * first[1]) / (w * first[0])
      // Rows of whole cells down the repeat, an even number of them so that a slid row meets its like across the seam
      const rows = layer.rows ? Math.max(2, Math.round(layer.rows / 2) * 2) : Math.max(2, Math.round(size / (cell * aspect) / 2) * 2)
      const cellHeight = size / rows
      const scale = layer.scale ?? 0.9
      // A copy keeps the crop's shape and fits its cell
      const copyWidth = Math.min(cell, cellHeight / aspect)
      const scatter = layer.scatter
      const largest = scatter?.sizes ? Math.max(...scatter.sizes) : 1
      const copies = pictures.map((picture) => motifCopy(picture, layer, copyWidth * scale * largest, copyWidth * aspect * scale * largest))
      const random = seeded(scatter?.seed ?? 9)
      const [canvas, motif] = scratch(size)
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < across; col++) {
          const [pick, gap, sized, dx0, dy0, turn] = [random(), random(), random(), random(), random(), random()]
          const copy = scatter ? copies[Math.floor(pick * copies.length)] : copies[(row * across + col) % copies.length]
          if (!copy || (scatter && gap < (scatter.gaps ?? 0))) continue
          const [low, high] = scatter?.sizes ?? [1, 1]
          const k = (low + (high - low) * sized) / largest
          const jitter = scatter?.jitter ?? 0
          const [ox, oy] = layer.offset ?? [0, 0]
          const cx = (col + (row % 2) * (layer.drop ?? 0.5) + 0.5 + ox + (dx0 - 0.5) * jitter) * cell
          const cy = (row + 0.5 + oy + (dy0 - 0.5) * jitter) * cellHeight
          const angle = (turn - 0.5) * 2 * (scatter?.spin ?? 0)
          for (const dx of [-size, 0, size]) {
            for (const dy of [-size, 0, size]) {
              motif.save()
              motif.translate(cx + dx, cy + dy)
              motif.rotate(angle)
              motif.drawImage(copy, (-copy.width * k) / 2, (-copy.height * k) / 2, copy.width * k, copy.height * k)
              motif.restore()
            }
          }
        }
      }
      laid(ctx, layer, () => ctx.drawImage(canvas, 0, 0))
      return
    }
    case "wear": {
      const { kind: _kind, strength = 0.5, seed = 3, opacity = 1, ...options } = layer
      const field = wearField(size, seed, options)
      const depth = strength * clamp(opacity) * 2
      const image = ctx.getImageData(0, 0, size, size)
      for (let i = 0; i < size * size; i++) {
        const value = field[i]!
        if (value === 0) continue
        // A share of the cloth's own colour, and a hair of light in its hue where a scuff is, so a dark cloth keeps its hue
        const gain = 1 + value * depth
        const lift = Math.max(0, value) * depth * FELT_LIFT * 2
        const o = i * 4
        const [r, g, b] = [image.data[o]!, image.data[o + 1]!, image.data[o + 2]!]
        const [lr, lg, lb] = hueLift(r, g, b, lift)
        image.data[o] = r * gain + lr
        image.data[o + 1] = g * gain + lg
        image.data[o + 2] = b * gain + lb
      }
      ctx.putImageData(image, 0, 0)
      return
    }
    case "grain": {
      const field = grainField(size, layer.seed ?? 7)
      const strength = (layer.strength ?? 0.5) * clamp(layer.opacity ?? 1)
      const image = ctx.getImageData(0, 0, size, size)
      for (let i = 0; i < size * size; i++) {
        const shift = field[i]! * strength * 255 * 0.5
        const o = i * 4
        image.data[o] = image.data[o]! + shift
        image.data[o + 1] = image.data[o + 1]! + shift
        image.data[o + 2] = image.data[o + 2]! + shift
      }
      ctx.putImageData(image, 0, 0)
    }
  }
}

/**
 * Bakes a mat into the picture that repeats over the table: a canvas of `size` pixels square (a power of two), the colour first, then each layer laid over it in order, as a texture that wraps with no seam. Give it to `Surface` through its `layers`,
 * which does this once for each mat and lets the picture go when the mat does; it is exported for a board that wants the picture itself.
 */
export function bakeMat(color: string, layers: readonly MatLayer[], size: number = MAT_SIZE): CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, size, size)
  for (const layer of layers) paint(ctx, size, layer)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 8
  return texture
}

/** The pictures for a `motif` layer from their addresses (pictures of the game's Sanity project), each `null` while it loads, has none or fails: the board's table is drawn again as each comes in */
export function useMatPictures(urls: readonly (string | null | undefined)[]): (HTMLImageElement | null)[] {
  const key = JSON.stringify(urls)
  const [images, setImages] = useState<Record<string, HTMLImageElement>>({})
  useEffect(() => {
    let live = true
    for (const url of JSON.parse(key) as (string | null)[]) {
      if (!url) continue
      const next = new Image()
      next.crossOrigin = "anonymous"
      next.src = url
      next.decode().then(
        () => live && setImages((had) => ({ ...had, [url]: next })),
        () => undefined,
      )
    }
    return () => {
      live = false
    }
  }, [key])
  return urls.map((url) => (url ? (images[url] ?? null) : null))
}

/** A picture for a `motif` layer from its address, as `useMatPictures` */
export const useMatPicture = (url: string | null | undefined): HTMLImageElement | null => useMatPictures([url])[0] ?? null
