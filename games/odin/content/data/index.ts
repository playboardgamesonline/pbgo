import type { SeedDoc } from "@pbgo/content-kit"
import { buildCards } from "./cards.ts"
import { buildColors } from "./colors.ts"
import { buildGame } from "./game.ts"
import { buildSettings } from "./settings.ts"
import { buildSpecials } from "./specials.ts"
import { buildTexts } from "./texts.ts"

/** Every document the Odin seed manages, as fresh objects: a run clones and completes them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildColors(), ...buildCards(), ...buildSpecials(), buildGame(), buildSettings(), buildTexts()]
}
