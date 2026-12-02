import type { SeedDoc } from "@pbgo/content-kit"
import { buildAdvancedCards } from "./advanced-cards.ts"
import { buildGame } from "./game.ts"
import { buildSettings } from "./settings.ts"
import { buildSpecialCards } from "./special-cards.ts"
import { buildSuitedCards } from "./suited-cards.ts"
import { buildSuits } from "./suits.ts"
import { buildTexts } from "./texts.ts"

/** Every document the Skull King seed manages, as fresh objects: a run clones and completes them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildSuits(), ...buildSuitedCards(), ...buildSpecialCards(), ...buildAdvancedCards(), buildGame(), buildSettings(), buildTexts()]
}
