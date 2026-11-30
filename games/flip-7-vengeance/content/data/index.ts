import type { SeedDoc } from "@pbgo/content-kit"
import { buildCards } from "./cards.ts"
import { buildGame } from "./game.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

/**
 * Every document the Flip 7: With a Vengeance seed manages, as fresh objects: a run clones and completes them. `texts` holds the words of the board only, Flip 7's that this game keeps; the words of the engine come after the engine and the
 * victory phrases at go-live, each a later pass of the skill `game-sanity-create`. Nothing goes into `audio`.
 */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildCards(), buildGame(), buildSettings(), buildTexts()]
}
