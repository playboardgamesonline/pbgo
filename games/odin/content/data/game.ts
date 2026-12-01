import type { SeedDoc } from "@pbgo/content-kit"

export const GAME_ID = "game"

/**
 * The `game` singleton. It holds images only (the card back, and the mat of the Board tab, which the box has none of), which come with the art, so the seed creates it empty:
 * the art slots need a document to fill, and the Studio shows it from the start.
 */
export function buildGame(): SeedDoc {
  return { _id: GAME_ID, _type: "game" }
}
