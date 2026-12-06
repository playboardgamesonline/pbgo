import type { SeedDoc } from "@pbgo/content-kit"
import { buildColorCards } from "./color-cards.ts"
import { buildColors } from "./colors.ts"
import { buildGame } from "./game.ts"
import { buildRocketCards } from "./rocket-cards.ts"
import { buildSettings } from "./settings.ts"
import { buildTaskCards } from "./task-cards.ts"
import { buildTaskTokens } from "./task-tokens.ts"
import { buildTexts } from "./texts.ts"

/** Every document The Crew's seed manages, as fresh objects: a run clones and completes them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildColors(), ...buildColorCards(), ...buildRocketCards(), ...buildTaskCards(), ...buildTaskTokens(), buildGame(), buildSettings(), buildTexts()]
}
