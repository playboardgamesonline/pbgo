import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { CARD_VALUES } from "../../apps/studio/schemaTypes/constants.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { SETTINGS_ID } from "./settings.ts"

/** A file is named after its slot: `card-42.png`, `start-up.png`, `card-back.png`, `logo.png` */
const card = { ratio: [900, 1390] as [number, number], maxSize: 1400 }

export const ART_SLOTS: ArtSlot[] = [
  ...CARD_VALUES.map((value): ArtSlot => ({ name: cardId(value), label: `Card ${value}`, ...card, docId: cardId(value), place: setField("image") })),
  { name: "start-up", label: "Start card going up, 1 to 99", ...card, docId: GAME_ID, place: setField("startUp") },
  { name: "start-down", label: "Start card going down, 100 to 2", ...card, docId: GAME_ID, place: setField("startDown") },
  { name: "card-back", label: "Back of the cards", ...card, docId: GAME_ID, place: setField("cardBack") },
  { name: "motif", label: "Pattern of the cloth", ratio: [1, 1], maxSize: 2048, docId: GAME_ID, place: setField("motif") },
  { name: "logo", label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
]
