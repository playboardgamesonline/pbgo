import type { SeedDoc } from "@pbgo/content-kit"
import { SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { SuitKey } from "../../apps/studio/schemaTypes/constants.ts"
import { localeName } from "./names.ts"
import type { Name } from "./names.ts"

// The names of the four suits: English as the booklet prints them (pp. 3, 8), the other languages translated (names.ts). The Jolly Roger, the name of the pirates' flag, is the same in every language.
// What colour a suit is and which one is trump are printed on the faces and counted by the engine: a suit document holds its key, its name and its pictogram, which comes with the art.
const NAMES: Record<SuitKey, Name> = {
  parrot: { en: "Parrot", fr: "Perroquet", es: "Loro", de: "Papagei" },
  map: { en: "Pirate Map", fr: "Carte au trésor", es: "Mapa del tesoro", de: "Schatzkarte" },
  chest: { en: "Treasure Chest", fr: "Coffre au trésor", es: "Cofre del tesoro", de: "Schatztruhe" },
  "jolly-roger": "Jolly Roger",
}

/** The `_id` of a suit: `suit-parrot`, `suit-jolly-roger`. */
export const suitId = (key: SuitKey) => `suit-${key}`

/** The name of a suit, as the seed writes it. */
export const suitNameOf = (key: SuitKey): Name => NAMES[key]

/** The seed documents of the four suits, in the order of the booklet's contents (p. 3). */
export function buildSuits(): SeedDoc[] {
  return SUIT_KEYS.map((key) => ({ _id: suitId(key), _type: "suit", key, name: localeName(NAMES[key]) }))
}
