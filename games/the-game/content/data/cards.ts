import type { SeedDoc } from "@pbgo/content-kit"
import { CARD_VALUES } from "../../apps/studio/schemaTypes/constants.ts"

export const cardId = (value: number) => `card-${value}`

/** The 98 cards: a number each, and the picture that comes with the art */
export const buildCards = (): SeedDoc[] => CARD_VALUES.map((value) => ({ _id: cardId(value), _type: "card", value }))
