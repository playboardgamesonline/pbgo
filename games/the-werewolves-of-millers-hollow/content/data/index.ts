import type { SeedDoc } from "@pbgo/content-kit"
import { GAME_ID } from "./art-manifest.ts"
import { buildBuildings, buildRoles } from "./names.ts"

/** Every document the seed manages, as fresh objects: a run clones and completes them. The `game` singleton starts empty: the art slots fill it. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildRoles(), ...buildBuildings(), { _id: GAME_ID, _type: "game" }]
}
