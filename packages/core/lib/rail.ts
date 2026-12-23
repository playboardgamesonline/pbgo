/**
 * The column of information of a game's screen: on a computer or a tablet held sideways, the right of the window is the platform's (the social dock, the players with their scores and the crown of the turn, the log and the chat), laid on the table with no
 * card behind it, and the board is centred in what is left. A phone and a window held upright have no room for it: their information stands in the corners, over the table.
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
