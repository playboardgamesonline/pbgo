// Cuts the sheets the owner hands over (a scan, a print sheet, a sprite sheet of their own files) into one file per slot, the way the skill `game-assets` says. It only takes away: a piece is
// a rectangle of the sheet, straightened, with its corners rounded and made smaller when asked. It never enlarges, recolours or redraws, never writes over a file and never touches the sheet.
import { existsSync, mkdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import sharp from "sharp"

export type Box = { x: number; y: number; width: number; height: number }
export type CutPlan = {
  sheet: string
  /** the pieces one by one, in the pixels of the sheet */
  pieces?: (Box & { slot: string })[]
  /** or a regular grid: the box of the first cell, the step from one cell to the next, and the slots row by row (`null` leaves a cell out) */
  grid?: Box & { stepX: number; stepY: number; columns: number; slots: (string | null)[] }
  /** degrees, to straighten a scan before it is cut */
  rotate?: number
  /** the radius of the corners, in pixels of the sheet: what is outside is transparent */
  corner?: number
  /** the widest a piece may come out: a larger one is made smaller, a smaller one is left as it is */
  maxWidth?: number
}
export type Cut = { slot: string; file: string; width: number; height: number }

const SLOT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** The pieces of a plan, a grid laid out. Throws a sentence that says what is wrong with the plan. */
export function piecesOf(plan: CutPlan): (Box & { slot: string })[] {
  const { grid } = plan
  if ((plan.pieces === undefined) === (grid === undefined)) throw new Error("A plan has `pieces` or a `grid`, one of the two")
  if (grid && (!Number.isInteger(grid.columns) || grid.columns < 1)) throw new Error("The grid has at least one column")
  const pieces = grid
    ? grid.slots.flatMap((slot, at) =>
        slot === null ? [] : [{ slot, x: Math.round(grid.x + (at % grid.columns) * grid.stepX), y: Math.round(grid.y + Math.floor(at / grid.columns) * grid.stepY), width: grid.width, height: grid.height }],
      )
    : (plan.pieces ?? [])
  if (pieces.length === 0) throw new Error("The plan cuts no piece")
  const seen = new Set<string>()
  for (const piece of pieces) {
    if (!SLOT.test(piece.slot)) throw new Error(`"${piece.slot}" is not a slot: small letters, digits and hyphens`)
    if (seen.has(piece.slot)) throw new Error(`The slot "${piece.slot}" is cut twice`)
    seen.add(piece.slot)
    if (![piece.x, piece.y, piece.width, piece.height].every(Number.isInteger) || piece.width < 1 || piece.height < 1) throw new Error(`The box of "${piece.slot}" is whole pixels`)
  }
  return pieces
}

const corners = (width: number, height: number, radius: number) => Buffer.from(`<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${radius}" ry="${radius}"/></svg>`)

/** Cuts the plan into `out`, or only says what it would cut (`write: false`). Everything is judged before the first file is written. */
export async function cutSheet(plan: CutPlan, out: string, options: { write: boolean }): Promise<Cut[]> {
  const pieces = piecesOf(plan)
  if (resolve(out) === resolve(dirname(plan.sheet))) throw new Error("The pieces go to another folder than the sheet's")
  const sheet = await sharp(plan.sheet).rotate().toBuffer()
  const straight = plan.rotate ? await sharp(sheet).rotate(plan.rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer() : sheet
  const size = await sharp(straight).metadata()
  const cuts = pieces.map((piece) => {
    if (piece.x < 0 || piece.y < 0 || piece.x + piece.width > size.width || piece.y + piece.height > size.height) throw new Error(`"${piece.slot}" reaches out of the sheet (${size.width} × ${size.height})`)
    const file = join(out, `${piece.slot}.png`)
    if (existsSync(file)) throw new Error(`${file} is there already: nothing is written over`)
    const width = Math.min(piece.width, plan.maxWidth ?? piece.width)
    return { piece, cut: { slot: piece.slot, file, width, height: Math.round((piece.height * width) / piece.width) } }
  })
  if (options.write) {
    mkdirSync(out, { recursive: true })
    for (const { piece, cut } of cuts) {
      const image = sharp(straight).extract({ left: piece.x, top: piece.y, width: piece.width, height: piece.height }).ensureAlpha()
      if (plan.corner) image.composite([{ input: corners(piece.width, piece.height, plan.corner), blend: "dest-in" }])
      // the corners are cut at the size of the sheet, so the piece is made smaller in a second pass
      await sharp(await image.png().toBuffer()).resize({ width: cut.width, height: cut.height, fit: "fill" }).png().toFile(cut.file)
    }
  }
  return cuts.map(({ cut }) => cut)
}
