import type { SeedDoc } from "@pbgo/content-kit"
import { buildGame } from "./game.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

/** Every document the Yam's seed manages, as fresh objects: a run clones and completes them. */
export function buildSeedDocs(): SeedDoc[] {
  return [buildGame(), buildSettings(), buildTexts()]
}
