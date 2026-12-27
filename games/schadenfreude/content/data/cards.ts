import type { SeedDoc } from "@pbgo/content-kit"
import { type CategoryKey, JESTER_VALUES, SUIT_KEYS, VALUES } from "../../apps/studio/schemaTypes/constants.ts"

/** A minus is written `minus-3` in an `_id` */
const idOf = (category: CategoryKey, value: number) => `card-${category}-${value < 0 ? `minus-${-value}` : value}`

/** The 50 cards: twelve in each suit and the two Jesters. `engine` is the name the engine gives the card */
export const CARD_LIST = [...SUIT_KEYS.flatMap((category) => VALUES.map((value) => ({ category: category as CategoryKey, value: value as number }))), ...JESTER_VALUES.map((value) => ({ category: "jester" as CategoryKey, value: value as number }))].map(
  ({ category, value }) => ({ category, value, id: idOf(category, value), engine: `${category}:${value}` }),
)

export const buildCards = (): SeedDoc[] => CARD_LIST.map(({ id, category, value }) => ({ _id: id, _type: "card", category, value }))
