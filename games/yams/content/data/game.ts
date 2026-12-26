import type { SeedDoc } from "@pbgo/content-kit"

export const GAME_ID = "game"

/** The `game` singleton. It holds an image only (an optional mat), which comes with the art, so the seed creates it empty: the art slots need a document to fill. */
export function buildGame(): SeedDoc {
  return { _id: GAME_ID, _type: "game" }
}
