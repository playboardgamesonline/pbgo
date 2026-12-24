/**
 * The column of information of a game's screen: on a computer or a tablet held sideways, the right of the window is the platform's (the social dock, the players with their scores and the crown of the turn, the log and the chat), laid on the table with no
 * card behind it, and the board stands a hair to the left of the middle of the window, clear of the column. A phone and a window held upright have no room for it: their information stands in the corners, over the table.
 *
 * One place says how wide it is, for the HUD that draws in it (`GameHud`) and for the table that keeps out of it (`useViewport` and the `Table` of `@pbgo/table`).
 */
export const RAIL = {
  /** How wide what it holds is: a share of the window, between two bounds in pixels, so that it follows the window and the board keeps the most of it */
  share: 0.16,
  least: 192,
  most: 288,
  /** The air at its right, between it and the edge of the window */
  margin: 24,
  /** Where the middle of the board stands across the window, as a share of its width (the owner, 2026-12-24: not quite the middle, 48 / 52) */
  centre: 0.48,
  /** The smallest window that has it: under it (a phone, whose `short` layout is 30rem high at the most, a tablet held upright) there is none */
  minWidth: 880,
  minHeight: 481,
  minAspect: 1.15,
} as const

/** How much of the right of a window the column takes, its margin included, in pixels: 0 when the window has none */
export function railWidth({ width, height }: { width: number; height: number }): number {
  if (width < RAIL.minWidth || height < RAIL.minHeight || width / height < RAIL.minAspect) return 0
  return Math.round(Math.min(RAIL.most, Math.max(RAIL.least, width * RAIL.share))) + RAIL.margin
}

/**
 * How much of the right of a window `width` wide is left out for the middle of the rest to be the middle of the board (`RAIL.centre`), in pixels: less than the column; what is centred on the board keeps out of the rest of it by itself. 0 for a window with no column (`rail` 0)
 */
export const boardAside = (rail: number, width: number): number => (rail > 0 ? Math.round(width * (1 - 2 * RAIL.centre)) : 0)

/** `boardAside` as a share of the window, in `vw`, for the styles of what is centred on the board (`--rail-mirror`) */
export const BOARD_ASIDE_VW = +(100 * (1 - 2 * RAIL.centre)).toFixed(3)
