import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { ADVANCED_CARD_KEYS, ADVANCED_CARDS, SPECIAL_CARD_KEYS, SPECIAL_CARDS, SUIT_KEYS, SUITS, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"
import { advancedCardId } from "./advanced-cards.ts"
import { GAME_ID } from "./game.ts"
import { SETTINGS_ID } from "./settings.ts"
import { specialCardId } from "./special-cards.ts"
import { SUITED_CARD_LIST } from "./suited-cards.ts"
import { suitId } from "./suits.ts"

// Every image the Skull King content needs, and where it goes. A file that fills a slot is named after the slot (`suited-card-parrot-7.png`, `card-back.png`, `logo.png`…) or by the name it has in the owner's
// material (`_ASSETS/catalog/games/skull-king`), case and underscores aside: `CARD_PARROT_07.png`, `CARD_PIRATE_ROSIE.png`, `CARD_BID_00_04.png`, `PICTOGRAM_JOLLY_ROGER.png`, `LOGO_SKULL_KING.png` fill their
// slots as they are (the aliases below). The slots of the advanced cards are there for the day the advanced rules come: the engine does not read them for now. The art folder is outside the repo and is passed
// with an absolute `--art-dir`. See docs/content-pipeline.md.

/** A face, the back of the deck and the faces of the bid cards are 500 by 700 (5:7): the owner's card files. */
const CARD_RATIO: [number, number] = [5, 7]

/** The back of the bid cards reads crosswise, 700 by 500: it is laid across a face to show a bid (p. 6). */
const BID_BACK_RATIO: [number, number] = [7, 5]

/** The number as the owner's file names write it, on two digits: `CARD_PARROT_07.png`. */
const twoDigits = (number: CardNumber) => String(number).padStart(2, "0")

/** The names of the owner's file of a suited card, without the extension: `card-parrot-07`, and the same without the leading zero. */
const suitedFaceNames = (suit: SuitKey, number: CardNumber) => [...new Set([`card-${suit}-${twoDigits(number)}`, `card-${suit}-${number}`])]

/** The pictogram of each suit: the disc of the suit's colour that the corner of its faces prints (`pictograms/PICTOGRAM_<SUIT>.png`), the stem of the owner's file being the slot's name. */
const pictogramSlots: ArtSlot[] = SUIT_KEYS.map((suit) => ({
  name: `pictogram-${suit}`,
  label: `Pictogram of the ${titleOf(SUITS, suit) ?? suit} suit`,
  maxSize: 512,
  docId: suitId(suit),
  place: setField("pictogram"),
}))

/** One slot per suited card: 56 faces, each card being the only one of its kind. The slot is named after the card's document. */
const suitedSlots: ArtSlot[] = SUITED_CARD_LIST.map(({ suit, number, id }) => ({
  name: id,
  aliases: suitedFaceNames(suit, number),
  label: `Face of the ${titleOf(SUITS, suit) ?? suit} ${number}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

/** One slot per face of the special cards: the five Pirates, the Tigress, the Skull King, the two Mermaids and the Escape, the face its five cards share. The owner's file is `CARD_<KEY>.png`. */
const specialSlots: ArtSlot[] = SPECIAL_CARD_KEYS.map((key) => ({
  name: specialCardId(key),
  aliases: [`card-${key}`],
  label: `Face of the ${titleOf(SPECIAL_CARDS, key) ?? key}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: specialCardId(key),
  place: setField("image"),
}))

/** One slot per face of the advanced cards: the Loot (the face its two cards share), the Kraken and the White Whale. The owner's file is `CARD_<KEY>.png`. */
const advancedSlots: ArtSlot[] = ADVANCED_CARD_KEYS.map((key) => ({
  name: advancedCardId(key),
  aliases: [`card-${key}`],
  label: `Face of the ${titleOf(ADVANCED_CARDS, key) ?? key} (advanced rules)`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: advancedCardId(key),
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "bid-card-0-4", aliases: ["card-bid-00-04"], label: "Bid card 0–4", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("bidCardLow") },
  { name: "bid-card-5-9", aliases: ["card-bid-05-09"], label: "Bid card 5–9", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("bidCardHigh") },
  { name: "bid-card-back", aliases: ["card-bid-back"], label: "Back of the bid cards", ratio: BID_BACK_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("bidCardBack") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
]

/**
 * The logo and the favicon are the shared `settings.logo` and `settings.favicon`: the same fields as every other game. The logo is the gold lettering of `brand/LOGO_SKULL_KING.png`, on a transparent ground, which
 * the black start screen of a table shows as it is; the favicon is the crowned skull on its compass, `brand/FAVICON_SKULL_KING.png`.
 */
const settingsSlots: ArtSlot[] = [
  { name: "logo", aliases: ["logo-skull-king"], label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
  { name: "favicon", aliases: ["favicon-skull-king"], label: "Favicon", ratio: [1, 1], maxSize: 512, docId: SETTINGS_ID, place: setField("favicon") },
]

export const ART_SLOTS: ArtSlot[] = [...pictogramSlots, ...suitedSlots, ...specialSlots, ...advancedSlots, ...gameSlots, ...settingsSlots]
