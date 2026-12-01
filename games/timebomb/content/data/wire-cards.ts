import type { SeedDoc } from "@pbgo/content-kit"
import { WIRE_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { WireKey } from "../../apps/studio/schemaTypes/constants.ts"
import { localeStringOf } from "./said.ts"
import type { Said } from "./said.ts"

type WireSpec = {
  /** The copies in the box (rulebook, p. 3), 40 wire cards in all. How many of them a table deals is the engine's (p. 9). */
  quantity: number
  /** The name. French: the rulebook's (pp. 3 and 6). English: the words of the rules spec (Glossary), ours, since IELLO's English rulebook was not read. */
  name: Said
}

// The three kinds of wire card, in the order of the rulebook. A wire card carries no effect or rule field: what a wire does when it is cut is the engine's, and the rules are the publisher's PDF linked in `settings`.
const SPECS: Record<WireKey, WireSpec> = {
  safe: { quantity: 31, name: { fr: "Câble Sécurisé", en: "Safe wire" } },
  defusing: { quantity: 8, name: { fr: "Câble de Désamorçage", en: "Defusing wire" } },
  bomb: { quantity: 1, name: { fr: "Bombe", en: "Bomb" } },
}

/** The `_id` of a wire card: `wire-card-safe`, `wire-card-defusing`, `wire-card-bomb`. */
export const wireCardId = (key: WireKey) => `wire-card-${key}`

/** A wire card of the game: its key in the Studio and its `_id`. */
export type WireCardRef = { key: WireKey; id: string }

/** The three wire cards, in the order of the rulebook. */
export const WIRE_CARD_LIST: WireCardRef[] = WIRE_KEYS.map((key) => ({ key, id: wireCardId(key) }))

/** The seed documents of the three wire cards: the key, the name and the copies; the picture comes with the art. */
export function buildWireCards(): SeedDoc[] {
  return WIRE_CARD_LIST.map(({ key, id }) => {
    const { quantity, name } = SPECS[key]
    return { _id: id, _type: "wireCard", key, name: localeStringOf(name), quantity }
  })
}
