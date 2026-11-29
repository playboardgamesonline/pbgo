import type { SeedDoc } from "@pbgo/content-kit"

export const GAME_ID = "game"

/** The `game` singleton: pictures only (the mats, the torii, the card back, the clue token, the mistakes) and the two 3D models, so the seed writes the document and the art fills it. */
export function buildGame(): SeedDoc {
  return { _id: GAME_ID, _type: "game" }
}
