import type { SeedDoc } from "@pbgo/content-kit"

export const GAME_ID = "game"

/**
 * The `game` singleton. It holds pictures only (the back of the cards, the back of the Mission cards and the Pili counter), which come with the art, so the seed creates it empty: the art slots need a document
 * to fill, and the Studio shows it from the start.
 */
export function buildGame(): SeedDoc {
  return { _id: GAME_ID, _type: "game" }
}
