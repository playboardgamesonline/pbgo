import { type MatLayer, type SurfaceProps, TABLE_FABRICS } from "@pbgo/table"
import { Color } from "three"

/**
 * The mat of the table: the wine velvet of a court cushion or a royal bed (the owner, 2026-12-23), laid in broad soft swells whose crests catch the light, with the leaf of the game's own card back embroidered here and there in a thin gold thread.
 */

/** Pixels across one repeat of the mat, and world units it covers */
const TILE_PIXELS = 2048
const TILE_WORLD = 14

/**
 * The leaf in the middle of the damask of the card back, as the outline of its panel in the pixels of that picture (760 by 1060): the leaf alone is embroidered, without the borders of the panels, which would draw a net over the table
 */
const BACK = { width: 760, height: 1060 }
const LEAF: readonly (readonly [number, number])[] = [
  [380, 558],
  [349, 596],
  [326, 650],
  [288, 648],
  [282, 668],
  [300, 702],
  [340, 716],
  [380, 738],
  [420, 716],
  [460, 702],
  [478, 668],
  [472, 648],
  [434, 650],
  [411, 596],
]
const LEFT = 282
const TOP = 558
const WIDE = 196
const TALL = 180

/** Leaves across and down one repeat of the mat, each row half a step from the last, the size of a leaf in its place, and the strokes of the picture the thread follows, by how dark they are (0 to 255) */
const ACROSS = 5
const ROWS = 6
const LEAF_SIZE = 0.35
const THREAD = [54, 80] as const

/** The leaf cut out of the picture of the card back, on nothing */
function leafOf(back: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = WIDE * 2
  canvas.height = TALL * 2
  const ctx = canvas.getContext("2d")!
  ctx.scale(2, 2)
  ctx.translate(-LEFT, -TOP)
  ctx.beginPath()
  for (const [x, y] of LEAF) ctx.lineTo(x, y)
  ctx.clip()
  ctx.drawImage(back, 0, 0, BACK.width, BACK.height)
  return canvas
}

/** How far the velvet (the edge of the table) and the middle of the pool are taken toward black from the colours of the settings */
const EDGE_DARKER = 0.15
const MIDDLE_DARKER = 0.1

const mixed = (from: string, to: string, share: number) => `#${new Color(from).lerp(new Color(to), share).getHexString()}`

/**
 * The mat, as data for the shared `Table`: the velvet is `surfaceDark` of the settings, the thread the `accent`, and the pool of light the `surface` colour in the middle. Changing the colours in the gamemaster changes the mat with them. `back` is the picture of the card back, null until it is in: the velvet is plain
 * until then. In a page with no document (a test), the layers are left out and the mat is its colour alone.
 */
export function matOf({ surface, surfaceDark, accent }: { surface: string; surfaceDark: string; accent: string }, radius: number, back: HTMLImageElement | null = null): SurfaceProps {
  const cloth = mixed(surfaceDark, "#000000", EDGE_DARKER)
  const layers: MatLayer[] = []
  if (typeof document !== "undefined") {
    layers.push({ kind: "velvet", strength: 0.4 })
    if (back) layers.push({ kind: "motif", picture: leafOf(back), ink: "dark", line: accent, levels: THREAD, across: ACROSS, rows: ROWS, scale: LEAF_SIZE, opacity: 0.4 })
  }
  return { ...TABLE_FABRICS.plush, color: cloth, layers, resolution: TILE_PIXELS, tile: TILE_WORLD, light: { center: mixed(surface, "#000000", MIDDLE_DARKER), radius } }
}
