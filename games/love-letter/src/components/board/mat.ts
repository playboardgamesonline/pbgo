import type { MatLayer, SurfaceProps } from "@pbgo/table"
import { Color } from "three"

/**
 * The mat of the table: a wine velvet with a damask woven into it, as the hangings of a court are, drawn by the game and not a photograph (nothing to license, nothing to load, and its colours are the settings'). The damask is a medallion of scrolls and a lily,
 * repeated small on a half-drop grid, a hair lighter than the velvet and touched with the gold of the faces, low enough that the cards keep their contrast; the pile of the velvet is shaded in broad soft patches, never a grain (the owner's call, 2026-11-28: a grain
 * showed as noise); the pool of light of the kit lights the middle and the edges fall into the dark. A table of a salon rather than a photograph. The table bakes it once into the picture that repeats over it.
 */

/** Pixels across one repeat of the mat, and world units it covers. The velvet's shading spans the whole repeat, so that it does not show as a pattern; the damask is drawn `MOTIFS` times across it, so that a medallion is about a third of a card wide and reads as a cloth and not as a print */
const TILE_PIXELS = 2048
const TILE_WORLD = 8.8
const MOTIFS = 8
/** Pixels across one damask, drawn `MOTIFS` times across the repeat */
const MOTIF_PIXELS = TILE_PIXELS / MOTIFS

/** How far the velvet (the edge of the table) and the middle of the pool are taken toward black from the colours of the settings: the edge much further, so that the middle of the table is lit and its edges fall into the dark */
const EDGE_DARKER = 0.82
const MIDDLE_DARKER = 0.45

const mixed = (from: string, to: string, share: number) => `#${new Color(from).lerp(new Color(to), share).getHexString()}`

/** One half of the medallion, the right one, drawn around (0, 0) in a box of 1 by 1.5: the other half is its mirror image */
function half(g: CanvasRenderingContext2D) {
  g.beginPath()
  // the lily at the top: a petal that leans out, and the stem
  g.moveTo(0, -0.7)
  g.bezierCurveTo(0.1, -0.62, 0.12, -0.5, 0.04, -0.42)
  g.bezierCurveTo(0.14, -0.5, 0.26, -0.5, 0.28, -0.6)
  g.bezierCurveTo(0.3, -0.44, 0.16, -0.36, 0.05, -0.36)
  g.lineTo(0, -0.36)
  // the great scroll of the side, which curls in at its foot
  g.moveTo(0.02, -0.28)
  g.bezierCurveTo(0.3, -0.3, 0.46, -0.12, 0.42, 0.08)
  g.bezierCurveTo(0.38, 0.28, 0.16, 0.34, 0.1, 0.2)
  g.bezierCurveTo(0.06, 0.1, 0.16, 0.02, 0.24, 0.08)
  g.bezierCurveTo(0.18, 0.12, 0.16, 0.18, 0.2, 0.2)
  g.bezierCurveTo(0.3, 0.2, 0.34, 0.04, 0.3, -0.06)
  g.bezierCurveTo(0.24, -0.2, 0.1, -0.22, 0.02, -0.2)
  // the leaf in the heart, and the drop under it
  g.moveTo(0, -0.14)
  g.bezierCurveTo(0.1, -0.06, 0.1, 0.08, 0, 0.18)
  g.moveTo(0, 0.26)
  g.bezierCurveTo(0.06, 0.32, 0.06, 0.4, 0, 0.44)
  // the curls of the foot, and the small scroll that answers the lily
  g.moveTo(0.02, 0.5)
  g.bezierCurveTo(0.16, 0.44, 0.3, 0.5, 0.3, 0.62)
  g.bezierCurveTo(0.3, 0.7, 0.2, 0.72, 0.18, 0.66)
  g.bezierCurveTo(0.22, 0.66, 0.24, 0.6, 0.2, 0.58)
  g.bezierCurveTo(0.14, 0.54, 0.06, 0.58, 0.02, 0.6)
  g.lineTo(0, 0.6)
  g.fill()
}

/** The medallion at (x, y), `size` pixels wide */
function medallion(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  for (const side of [1, -1]) {
    g.save()
    g.translate(x, y)
    g.scale(side * size, size)
    half(g)
    g.restore()
  }
}

/** A small four-petal flower between the medallions, so that the cloth has no empty diamond */
function flower(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  g.save()
  g.translate(x, y)
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2)
    g.beginPath()
    g.ellipse(0, -size * 0.55, size * 0.18, size * 0.42, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.beginPath()
  g.arc(0, 0, size * 0.14, 0, Math.PI * 2)
  g.fill()
  g.restore()
}

/** The ogee frame: four thin S-curves from the middle of one side of the repeat to the middle of the next, a diamond with waved sides round the middle medallion; the curves of the next repeats close the same frame round the medallions of the corners */
function ogees(g: CanvasRenderingContext2D, size: number) {
  g.lineWidth = size * 0.01
  g.lineCap = "round"
  g.beginPath()
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ] as const) {
    const at = (x: number, y: number): [number, number] => [(0.5 + sx * (x - 0.5)) * size, (0.5 + sy * (y - 0.5)) * size]
    g.moveTo(...at(0.5, 0))
    g.bezierCurveTo(...at(0.7, 0.02), ...at(0.8, 0.48), ...at(1, 0.5))
  }
  g.stroke()
}

/**
 * The damask, painted on a square canvas that repeats with no seam: medallions on a half-drop grid (one in the middle, one shared by the four corners), the flowers where the frames meet (the middle of each side, shared with the next repeat), and the waved
 * frame between them. Everything that crosses an edge is drawn again on the other side, so the repeat joins.
 */
export function paintDamask(size: number, ink: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const g = canvas.getContext("2d")!
  g.fillStyle = ink
  g.strokeStyle = ink
  ogees(g, size)
  const m = size * 0.4
  for (const [x, y] of [
    [0.5, 0.5],
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const)
    medallion(g, x * size, y * size, m)
  for (const [x, y] of [
    [0.5, 0],
    [0.5, 1],
    [0, 0.5],
    [1, 0.5],
  ] as const)
    flower(g, x * size, y * size, size * 0.07)
  return canvas
}

/** A small seeded random generator (mulberry32): the velvet is the same on every client, and a picture of the table never calls `Math.random` */
function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Smooth random values between -1 and 1 on a `cells` by `cells` grid that wraps, read anywhere in [0, 1) with a smooth interpolation: the slow folds of a cloth, with no speckle */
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
 * The velvet: the pile of a cloth catches the light where it is brushed one way and goes dark where it is brushed the other, in broad soft patches with no grain. Two layers of slow folds, laid over the colour of the mat as white where the pile catches the light and
 * black where it does not, each at most `depth` of the way; it repeats with no seam
 */
export function paintVelvet(size: number, depth: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const g = canvas.getContext("2d")!
  const image = g.createImageData(size, size)
  const broad = folds(3, 11)
  const fine = folds(7, 29)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const value = Math.max(-1, Math.min(1, broad(x / size, y / size) * 0.75 + fine(x / size, y / size) * 0.35))
      const at = (y * size + x) * 4
      const shade = value > 0 ? 255 : 0
      image.data[at] = image.data[at + 1] = image.data[at + 2] = shade
      image.data[at + 3] = Math.round(Math.abs(value) * depth * 255)
    }
  g.putImageData(image, 0, 0)
  return canvas
}

let velvet: HTMLCanvasElement | undefined
const velvetOf = () => (velvet ??= paintVelvet(TILE_PIXELS, 0.1))

/** The damask of the colours of the settings, painted once for a pair of colours */
const painted = new Map<string, HTMLCanvasElement>()
function damaskOf(ink: string): HTMLCanvasElement {
  let canvas = painted.get(ink)
  if (!canvas) {
    canvas = paintDamask(MOTIF_PIXELS, ink)
    painted.set(ink, canvas)
  }
  return canvas
}

/**
 * The mat, as data for the shared `Table`: the velvet is `surfaceDark` of the settings taken far toward black, its pile shaded in broad soft patches, the damask a little of the gold `accent` woven into it, and the pool of light the `surface` colour, taken less far
 * toward black, in the middle, so that the middle of the table is lit and its edges are in the dark. Changing the colours in the gamemaster changes the mat with them. In a page with no document (a test), the pictures are left out and the mat is its colour alone.
 */
export function matOf({ surface, surfaceDark, accent }: { surface: string; surfaceDark: string; accent: string }, radius: number): SurfaceProps {
  const cloth = mixed(surfaceDark, "#000000", EDGE_DARKER)
  const layers: MatLayer[] = []
  if (typeof document !== "undefined")
    layers.push(
      { kind: "picture", picture: velvetOf(), blend: "normal" },
      { kind: "picture", picture: damaskOf(mixed(cloth, accent, 0.35)), repeat: MOTIFS, blend: "normal", opacity: 0.12 },
    )
  return { color: cloth, layers, resolution: TILE_PIXELS, tile: TILE_WORLD, light: { center: mixed(surface, "#000000", MIDDLE_DARKER), radius } }
}
