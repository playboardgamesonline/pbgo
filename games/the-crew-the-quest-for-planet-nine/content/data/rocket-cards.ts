import type { SeedDoc } from "@pbgo/content-kit"
import { ROCKET_VALUES } from "../../apps/studio/schemaTypes/constants.ts"
import type { RocketValue } from "../../apps/studio/schemaTypes/constants.ts"

// A rocket card holds no text of its own: it is named by its value, printed on its face, and that it is a trump and the rocket 4 makes the commander are the engine's. One card of each value, so no quantity.

/** The `_id` of a rocket card: `rocket-card-1` … `rocket-card-4`. */
export const rocketCardId = (value: RocketValue) => `rocket-card-${value}`

/** The seed documents of the four rocket cards, 1 to 4 (p. 2). */
export function buildRocketCards(): SeedDoc[] {
  return ROCKET_VALUES.map((value) => ({ _id: rocketCardId(value), _type: "rocketCard", value }))
}
