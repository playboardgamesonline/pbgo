import type { SeedDoc } from "@pbgo/content-kit"
import { ADVANCED_CARD_KEYS, ADVANCED_COPIES } from "../../apps/studio/schemaTypes/constants.ts"
import type { AdvancedCardKey } from "../../apps/studio/schemaTypes/constants.ts"
import { localeName } from "./names.ts"
import type { Name } from "./names.ts"

// The advanced cards of the optional rules (p. 3, pp. 16–17), which the rules spec leaves out: the engine does not read them for now, and they are seeded so that the owner's art has a place to go.
// Their names are words of the game, English as the booklet prints them, translated (names.ts). What a card does is the engine's.
const NAMES: Record<AdvancedCardKey, Name> = {
  loot: { en: "Loot", fr: "Butin", es: "Botín", de: "Beute" },
  kraken: { en: "Kraken", fr: "Kraken", es: "Kraken", de: "Krake" },
  "white-whale": { en: "White Whale", fr: "Baleine blanche", es: "Ballena blanca", de: "Weißer Wal" },
}

/** The `_id` of an advanced card: `advanced-card-loot`, `advanced-card-white-whale`. */
export const advancedCardId = (key: AdvancedCardKey) => `advanced-card-${key}`

/** The name of an advanced card, as the seed writes it. */
export const advancedNameOf = (key: AdvancedCardKey): Name => NAMES[key]

/** The seed documents of the three faces of the advanced cards, in the order of the booklet's contents (p. 3), with their copies: the 4 advanced cards of the box. */
export function buildAdvancedCards(): SeedDoc[] {
  return ADVANCED_CARD_KEYS.map((key) => ({ _id: advancedCardId(key), _type: "advancedCard", key, name: localeName(NAMES[key]), quantity: ADVANCED_COPIES[key] }))
}
