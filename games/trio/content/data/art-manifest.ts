import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import type { CardNumber } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { SETTINGS_ID } from "./settings.ts"

// Every image the Trio content needs, and where it goes. A file that fills a slot is named after the slot: `card-7.png`, `card-back.png`, `logo.png`… Case, spaces and `_` do not matter, so the names of
// the owner's files fill their slots as they are (the aliases below): the faces ` cartes_TOP_trio_1.png` to ` cartes_TOP_trio_34.png` and the back `cartes_verso.png` (cards/, the press kit's own names, the
// faces starting with a space), `LOGO_TRIO_WHITE.png` and `FAVICON_TRIO.png` (brand/). The art folder is outside the repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** A face and the back are 378 by 591: the owner's card files, the black border of the printed card included. */
const CARD_RATIO: [number, number] = [378, 591]

/**
 * The number in the name of the owner's file of a face: the press kit names the twelve faces one number in three, 1, 4, 7 … 34, so the face of the number n is ` cartes_TOP_trio_<3n − 2>.png`
 * (`_1` is the 1, `_4` the 2, `_19` the 7, `_34` the 12, as each face shows).
 */
export const ownerFaceNumber = (number: CardNumber) => 3 * number - 2

/** The name of the owner's file of a face, without its extension: as it is, with its leading space, and the same name without it. */
const ownerFaceNames = (number: CardNumber) => [` cartes_TOP_trio_${ownerFaceNumber(number)}`, `cartes_TOP_trio_${ownerFaceNumber(number)}`]

/** One slot per number: 12 faces for the 36 cards, since the three copies of a number share their face. The slot is named after the card's document. */
const faceSlots: ArtSlot[] = CARD_LIST.map(({ number, id }) => ({
  name: id,
  aliases: ownerFaceNames(number),
  label: `Face of the ${number}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back", "cartes-verso"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
]

/**
 * The logo and the favicon are the shared `settings.logo` and `settings.favicon`: the same fields as every other game. The logo is the white one (`LOGO_TRIO_WHITE.png`): the start screen of a table is
 * black and shows the logo as it is, as the box prints the white wordmark on black, so the black `LOGO_TRIO.png` fills no slot. The favicon is the avocado of `FAVICON_TRIO.png` (512 px); `FAVICON.png` is the
 * same picture at 1024 px and would fill the same slot: one of the two goes in the art folder.
 */
const settingsSlots: ArtSlot[] = [
  { name: "logo", aliases: ["logo-trio-white"], label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
  { name: "favicon", aliases: ["favicon-trio"], label: "Favicon", ratio: [1, 1], maxSize: 512, docId: SETTINGS_ID, place: setField("favicon") },
]

export const ART_SLOTS: ArtSlot[] = [...faceSlots, ...gameSlots, ...settingsSlots]
