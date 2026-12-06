import type { SeedDoc } from "@pbgo/content-kit"

export const GAME_ID = "game"

/**
 * The `game` singleton. It holds images only (the optional mat, the two card backs, the reminder card and the sides of the radio communication, distress signal and commander tokens), which come with the art,
 * so the seed creates it empty: the art slots need a document to fill, and the Studio shows it from the start.
 */
export function buildGame(): SeedDoc {
  return { _id: GAME_ID, _type: "game" }
}
