import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { CARDS, TEAM_CARDS } from "../../apps/studio/schemaTypes/constants.ts"

// Every picture the content needs, and where it goes. A file that fills a slot is named after the slot (`card-life.webp`). The art folder is outside the repo and is passed with an absolute `--art-dir`. Only the publisher's pictures, and
// the motif, which is cut out of them.

export const GAME_ID = "game"

/** The shared `settings` singleton, which holds the logo of every game */
export const SETTINGS_ID = "settings"

/** The `_id` of a card and the name of its art file: `card-life` … `card-absolute-35` */
export const cardId = (key: string) => `card-${key}`

/** The faces and the back are 500 by 861 */
const CARD_RATIO: [number, number] = [500, 861]
const SQUARE: [number, number] = [1, 1]

const cardSlots: ArtSlot[] = CARDS.map(({ title, value }) => ({ name: cardId(value), label: `Face of ${title}`, ratio: CARD_RATIO, maxSize: 1400, docId: cardId(value), place: setField("image") }))

const teamSlots: ArtSlot[] = TEAM_CARDS.flatMap(({ title, field, laurels, mark }) => [
  { name: `team-${title.toLowerCase()}-card`, label: `Card of the team ${title}`, ratio: CARD_RATIO, maxSize: 1410, docId: GAME_ID, place: setField(field) },
  { name: `team-${title.toLowerCase()}-card-laurels`, label: `Card of the team ${title}, the side in its laurels`, ratio: CARD_RATIO, maxSize: 1410, docId: GAME_ID, place: setField(laurels) },
  { name: `team-${title.toLowerCase()}`, label: `Symbol of the team ${title}, cut out of its card`, ratio: SQUARE, maxSize: 512, docId: GAME_ID, place: setField(mark) },
])

export const ART_SLOTS: ArtSlot[] = [
  ...cardSlots,
  { name: "card-back", label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  ...teamSlots,
  { name: "table-motif", label: "Table motif", ratio: SQUARE, maxSize: 2048, docId: GAME_ID, place: setField("tableMotif") },
  { name: "logo", label: "Logo", maxSize: 1500, docId: SETTINGS_ID, place: setField("logo") },
]
