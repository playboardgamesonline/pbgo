import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { COLORS, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { SPECIAL_LIST } from "./specials.ts"
import { SETTINGS_ID } from "./settings.ts"

// Every image the Odin content needs, and where it goes. A file that fills a slot is named after the slot: `card-red-3.png`, `card-back.png`, `logo.png`… Case and `_` do not matter, so the names of the owner's files fill their
// slots as they are: `CARD_RED_3.png` to `CARD_BLACK_9.png`, `CARD_BACK.png`, `LOGO_ODIN.png` and `FAVICON_ODIN.png` (the aliases below). The art folder is outside the repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** The faces and the back are 338 by 676 (1:2): the owner's card files, the white margin of the printed card included. */
const CARD_RATIO: [number, number] = [338, 676]

/** One slot per card: 54 faces, each card being the only one of its kind. The slot is named after the `_id` of the card, which is the name of the owner's file. */
const faceSlots: ArtSlot[] = CARD_LIST.map(({ color, number, id }) => ({
  name: id,
  label: `Face of the ${titleOf(COLORS, color) ?? color} ${number}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

/** The face of the card of each expansion, the size of the others. The owner's files are `CARD_THOR_10.png` and `CARD_GOAT.png` (the aliases). */
const specialSlots: ArtSlot[] = SPECIAL_LIST.map(({ id, en }) => ({
  name: id,
  ...(id === "card-thor" ? { aliases: ["card-thor-10"] } : {}),
  label: `Face of ${en}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
]

/** The logo and the favicon are the shared `settings.logo` and `settings.favicon`: the same fields as every other game. */
const settingsSlots: ArtSlot[] = [
  { name: "logo", aliases: ["logo-odin"], label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
  { name: "favicon", aliases: ["favicon-odin"], label: "Favicon", ratio: [1, 1], maxSize: 512, docId: SETTINGS_ID, place: setField("favicon") },
]

export const ART_SLOTS: ArtSlot[] = [...faceSlots, ...specialSlots, ...gameSlots, ...settingsSlots]
