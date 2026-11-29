import { localeString } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { BONUS_TILE_NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import type { BonusTileKey, BonusTileNumber } from "../../apps/studio/schemaTypes/constants.ts"

export type TileSpec = { key: BonusTileKey; name: Localized }

// The six tiles of 5 Flamboyants, numbered in the order the Grands Feux rulebook describes their effects (p. 11): a clue token, an Error tile turned back with a clue token, a colour clue, a value clue,
// a discarded card shuffled back into the deck, a discarded card put into play. The rulebook gives them no name: the names are PBGO's own, and the English key is the stable id of a tile.
// A tile holds no effect text: the rules reach players as the rulebook's PDF links (`settings`), and what a tile does is the engine's, which does not play the expansion yet.
// Exported so the tests can check the keys and the names by tile number.
export const TILE_SPECS: Record<BonusTileNumber, TileSpec> = {
  1: { key: "extraClue", name: { fr: "Jeton en plus", en: "Extra clue", es: "Pista extra", de: "Extra-Hinweis" } },
  2: { key: "repair", name: { fr: "Réparation", en: "Repair", es: "Reparación", de: "Reparatur" } },
  3: { key: "colorClue", name: { fr: "Information couleur", en: "Color clue", es: "Pista de color", de: "Farbhinweis" } },
  4: { key: "numberClue", name: { fr: "Information valeur", en: "Number clue", es: "Pista de número", de: "Zahlenhinweis" } },
  5: { key: "recycle", name: { fr: "Recyclage", en: "Recycle", es: "Reciclaje", de: "Recycling" } },
  6: { key: "secondChance", name: { fr: "Seconde chance", en: "Second chance", es: "Segunda oportunidad", de: "Zweite Chance" } },
}

export const bonusTileId = (number: BonusTileNumber) => `bonus-tile-${number}`

/** The six tiles of the 5 Flamboyants expansion. */
export function buildBonusTiles(): SeedDoc[] {
  return BONUS_TILE_NUMBERS.map((number) => {
    const spec = TILE_SPECS[number]
    return {
      _id: bonusTileId(number),
      _type: "bonusTile",
      key: spec.key,
      number,
      name: localeString(spec.name),
    }
  })
}
