import type { SeedDoc } from "@pbgo/content-kit"
import { buildCards } from "./cards.ts"
import { buildGame } from "./game.ts"
import { buildMissions } from "./missions.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

/** Every document the Pili Pili seed manages, as fresh objects: a run clones and completes them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildCards(), ...buildMissions(), buildGame(), buildSettings(), buildTexts()]
}
