import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { CATEGORIES, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import type { CategoryKey } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { SETTINGS_ID } from "./settings.ts"

// Every image the Flip 7: With a Vengeance content needs, and where it goes: Flip 7's slots, with the faces of this deck. A file that fills a slot
// is named after the slot: `number-7.svg`, `lucky-13.png`, `minus-4.png`, `steal.png`, `card-back.png`… Case and `_` do not matter, and a number
// also answers to its figure (`7.png`) and every face to the name of the owner's file (`CARD_NUMBER_07.svg`, `CARD_SPECIAL_LUCKY_THIRTEEN.svg`,
// `CARD_MODIFIER_DIVIDE_2.svg`: `_ASSETS/catalog/games/flip-7/_EXPANSIONS/flip-7-vengeance/cards/fr`). See docs/content-pipeline.md.

/** A card is 5:7, as Flip 7's slots ask (the seed reads no proportions from an SVG). */
const CARD_RATIO: [number, number] = [5, 7]

/** The name of the owner's file for each special card, which spells its figure in words. */
const OWNER_SPECIAL_NAMES: Record<string, string> = { zero: "zero", "unlucky-7": "unlucky-seven", "lucky-13": "lucky-thirteen" }

/** The other names a card answers to: the figure printed on a number, and the name of the owner's file. */
function aliasesOf(category: CategoryKey, key: string): string[] {
  if (category === "number") return [key, `card-number-${key.padStart(2, "0")}`]
  if (category === "special") return [`card-special-${OWNER_SPECIAL_NAMES[key] ?? key}`]
  return [`card-${category}-${key}`]
}

/** The French face of each card, one slot per card of the box: 27 cards for the 108, since every copy of a card shares its picture. The slot is named after the key of the engine's catalogue. */
const faceSlots: ArtSlot[] = CARD_LIST.map(({ category, key, id, engineKey }) => ({
  name: engineKey,
  aliases: aliasesOf(category, key),
  label: `Face of the ${CATEGORIES[category].title.toLowerCase()} ${titleOf(CATEGORIES[category].choices, key) ?? key}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

/** The English face of each card, shown in every language but French: `number-7-en.svg`, `steal-en.svg`… They come from the English rulebook, which draws every card as vectors */
const englishFaceSlots: ArtSlot[] = faceSlots.map((slot) => ({
  ...slot,
  name: `${slot.name}-en`,
  aliases: [],
  label: `${slot.label} (English)`,
  place: setField("imageEn"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  // The two stickers that lie on the table over a player's line: an SVG each, kept as it is, whatever its proportions
  { name: "bust", label: "Bust sticker", maxSize: 1200, docId: GAME_ID, place: setField("bust") },
  { name: "bonus", label: "Flip 7 bonus badge (+15)", maxSize: 1200, docId: GAME_ID, place: setField("bonus") },
  { name: "box-front", label: "Box, front", maxSize: 2000, docId: GAME_ID, place: setField("boxFront") },
  { name: "box-back", label: "Box, back (optional)", maxSize: 2000, docId: GAME_ID, place: setField("boxBack") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
]

/** The logo is the shared `settings.logo`: the same field as every other game. */
const settingsSlots: ArtSlot[] = [{ name: "logo", label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") }]

export const ART_SLOTS: ArtSlot[] = [...faceSlots, ...englishFaceSlots, ...gameSlots, ...settingsSlots]
