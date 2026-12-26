import type { Place } from "@pbgo/table"

/**
 * The layout of the Yam's table: the score sheet of every player on the left, the dice thrown on the right, side by side in front of the viewer, as a sheet and a tray lie on a real table. The sheet grows a column for each
 * player; the tray stays the same.
 */
export const LAYOUT = {
  /** The column of the names of the boxes, and each player's column, in world units */
  labels: 2.1,
  column: 0.95,
  /** The height of a row of the sheet */
  row: 0.36,
  /** The room between the sheet and the tray */
  gap: 0.9,
  /** The tray the dice are thrown in */
  tray: { width: 4.8, depth: 3.8 },
  /** The edge of a die, and the step between two dice lying in a row before the first roll */
  die: 0.78,
  step: 0.95,
  /** How high a die the player keeps is lifted */
  lift: 0.55,
}

/** The rows of the sheet, from the top: the names, the six boxes of the upper part, its total and its bonus, the seven boxes of the lower part, the total */
export const SHEET_ROWS = 17
export const HEADER_ROW = 0
export const UPPER_TOTAL_ROW = 7
export const BONUS_ROW = 8
export const TOTAL_ROW = 16

/** The row of the sheet of a box, by its place in `CATEGORIES`, and the box of a row (-1 for a row that holds no box) */
export const rowOfBox = (box: number) => (box < 6 ? box + 1 : box + 3)
export const boxOfRow = (row: number) => (row >= 1 && row <= 6 ? row - 1 : row >= 9 && row <= 15 ? row - 3 : -1)

export type Spot = { x: number; z: number; width: number; depth: number }

/** Where the sheet and the tray lie at a table of `players` players */
export function tableOf(players: number): { sheet: Spot; tray: Spot } {
  const L = LAYOUT
  const sheetWidth = L.labels + L.column * players
  const sheetDepth = L.row * SHEET_ROWS
  const total = sheetWidth + L.gap + L.tray.width
  const left = -total / 2
  return {
    sheet: { x: left + sheetWidth / 2, z: 0, width: sheetWidth, depth: sheetDepth },
    tray: { x: left + sheetWidth + L.gap + L.tray.width / 2, z: 0, width: L.tray.width, depth: L.tray.depth },
  }
}

/** Where die `i` lies before the first roll of a turn: in a row across the middle of the tray */
export const restingSpot = (tray: Spot, i: number) => ({ x: tray.x + (i - 2) * LAYOUT.step, z: tray.z })

/** The corners of a spot, for the camera */
export const quadOf = ({ x, z, width, depth }: Spot): Place[] => [
  { x: x - width / 2, z: z - depth / 2 },
  { x: x + width / 2, z: z - depth / 2 },
  { x: x + width / 2, z: z + depth / 2 },
  { x: x - width / 2, z: z + depth / 2 },
]
