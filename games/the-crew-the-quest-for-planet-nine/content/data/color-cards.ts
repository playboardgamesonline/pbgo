import type { SeedDoc } from "@pbgo/content-kit"
import { COLOR_KEYS, VALUES } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardValue, ColorKey } from "../../apps/studio/schemaTypes/constants.ts"

// A color card holds no text of its own: it is named by its value and its color, both printed on its face with the symbol of its color, and what it beats is the engine's (the rules spec,
// docs/games/the-crew-the-quest-for-planet-nine/rules.md, Winning a trick). One card of each value in each color, so no quantity.

/** The `_id` of a color card: `color-card-pink-1` … `color-card-yellow-9`. */
export const colorCardId = (color: ColorKey, value: CardValue) => `color-card-${color}-${value}`

/** A color card of the deck: its color, its value and its `_id`. */
export type ColorCardRef = { color: ColorKey; value: CardValue; id: string }

/** The 36 color cards, color by color in the order of the rulebook (p. 3), 1 to 9 in each. */
export const COLOR_CARD_LIST: ColorCardRef[] = COLOR_KEYS.flatMap((color) => VALUES.map((value) => ({ color, value, id: colorCardId(color, value) })))

/** The seed documents of the 36 color cards. */
export function buildColorCards(): SeedDoc[] {
  return COLOR_CARD_LIST.map(({ color, value, id }) => ({ _id: id, _type: "colorCard", value, color }))
}
