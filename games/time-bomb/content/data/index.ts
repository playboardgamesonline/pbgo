import type { SeedDoc } from "@pbgo/content-kit"
import { buildGame } from "./game.ts"
import { buildRoleCards } from "./role-cards.ts"
import { buildSettings } from "./settings.ts"
import { buildTeams } from "./teams.ts"
import { buildTexts } from "./texts.ts"
import { buildWireCards } from "./wire-cards.ts"

/** Every document the TimeBomb seed manages, as fresh objects: a run clones and completes them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildTeams(), ...buildRoleCards(), ...buildWireCards(), buildGame(), buildSettings(), buildTexts()]
}
