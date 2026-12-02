import type { SeedDoc } from "@pbgo/content-kit"
import { SPECIAL_CARD_KEYS, SPECIAL_COPIES } from "../../apps/studio/schemaTypes/constants.ts"
import type { SpecialCardKey } from "../../apps/studio/schemaTypes/constants.ts"
import { localeName } from "./names.ts"
import type { Name } from "./names.ts"

// The names of the special cards. The five Pirates are named as the booklet names them (p. 18: Rosie D’ Laney, whose banner reads "Rosie de Laney"; Bendt the Bandit; Rascal of Roatan; Juanita Jade; Harry the
// Giant), the two Mermaids as the banners of their faces do (Alyra, Sirena), and the Skull King as he is: the faces print these names in English, so they are the same in every language. The Tigress and the
// Escape are words of the game (p. 10, p. 11), with a French DRAFT for the owner to read (names.ts). What a card beats, the Tigress's choice and the bonus points are the engine's.
const NAMES: Record<SpecialCardKey, Name> = {
  "pirate-rosie": "Rosie D’ Laney",
  "pirate-bendt": "Bendt the Bandit",
  "pirate-rascal": "Rascal of Roatan",
  "pirate-juanita": "Juanita Jade",
  "pirate-harry": "Harry the Giant",
  tigress: { en: "Tigress", fr: "Tigresse" },
  "skull-king": "Skull King",
  "mermaid-alyra": "Alyra",
  "mermaid-sirena": "Sirena",
  escape: { en: "Escape", fr: "Fuite" },
}

/** The `_id` of a special card: `special-card-pirate-rosie`, `special-card-escape`. */
export const specialCardId = (key: SpecialCardKey) => `special-card-${key}`

/** The name of a special card, as the seed writes it. */
export const specialNameOf = (key: SpecialCardKey): Name => NAMES[key]

/** The seed documents of the ten faces of the special cards, in the order of the booklet's contents (p. 3), with their copies: the 14 special cards of the deck. */
export function buildSpecialCards(): SeedDoc[] {
  return SPECIAL_CARD_KEYS.map((key) => ({ _id: specialCardId(key), _type: "specialCard", key, name: localeName(NAMES[key]), quantity: SPECIAL_COPIES[key] }))
}
