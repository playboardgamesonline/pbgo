import type { SeedDoc } from "@pbgo/content-kit"
import { buildBonusTiles } from "./bonus-tiles.ts"
import { buildCards } from "./cards.ts"
import { buildGame } from "./game.ts"
import { buildSettings } from "./settings.ts"
import { buildSuits } from "./suits.ts"
import { buildTexts } from "./texts.ts"

/** Every document the Hanabi seed manages, as fresh objects: a run clones and completes them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildSuits(), ...buildCards(), ...buildBonusTiles(), buildGame(), buildTexts(), buildSettings()]
}
