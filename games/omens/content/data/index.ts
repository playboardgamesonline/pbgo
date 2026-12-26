import type { SeedDoc } from "@pbgo/content-kit"
import { CARDS } from "../../apps/studio/schemaTypes/constants.ts"
import { cardId, GAME_ID, SETTINGS_ID } from "./art-manifest.ts"

/** Every document the seed manages, as fresh objects: a run clones and completes them. The `game` and `settings` singletons start empty: the art slots fill them. */
export function buildSeedDocs(): SeedDoc[] {
  return [...CARDS.map(({ value }) => ({ _id: cardId(value), _type: "card", key: value })), { _id: GAME_ID, _type: "game" }, { _id: SETTINGS_ID, _type: "settings" }]
}
