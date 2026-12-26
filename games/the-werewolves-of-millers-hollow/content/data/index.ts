import type { SeedDoc } from "@pbgo/content-kit"
import { GAME_ID, SETTINGS_ID } from "./art-manifest.ts"
import { buildBuildings, buildRoles } from "./names.ts"

/** Every document the seed manages, as fresh objects: a run clones and completes them. The `game` and `settings` singletons start empty: the art slots fill them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...buildRoles(), ...buildBuildings(), { _id: GAME_ID, _type: "game" }, { _id: SETTINGS_ID, _type: "settings" }]
}
