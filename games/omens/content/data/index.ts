import { localeString, localeText } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"
import { CARDS } from "../../apps/studio/schemaTypes/constants.ts"
import { cardId, GAME_ID } from "./art-manifest.ts"
import { CARD_WORDS } from "./card-words.ts"
import { buildSettings } from "./settings.ts"
import { buildTexts } from "./texts.ts"

/** The words of a card: the six cards worth 30 to 35 share theirs */
export const wordsOf = (key: string) => CARD_WORDS[key.startsWith("absolute") ? "absolute" : key]!

/** Every document the seed manages, as fresh objects: a run clones and completes them. The `game` singleton starts empty: the art slots fill it. */
export function buildSeedDocs(): SeedDoc[] {
  const cards = CARDS.map(({ value }) => ({ _id: cardId(value), _type: "card", key: value, name: localeString(wordsOf(value).name), effect: localeText(wordsOf(value).effect) }))
  return [...cards, { _id: GAME_ID, _type: "game" }, buildSettings(), buildTexts()]
}
