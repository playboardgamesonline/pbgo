import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { LEVEL_VALUES } from "../../apps/studio/schemaTypes/constants.ts"
import { GAME_ID } from "./game.ts"
import { levelId } from "./levels.ts"
import { SETTINGS_ID } from "./settings.ts"

const card = { ratio: [480, 740] as [number, number], maxSize: 1400 }

/** A file is named after its slot: `level-4.png`, `ground.png`, `digits.png`, `card-back.png`, `logo.webp` */
export const ART_SLOTS: ArtSlot[] = [
  ...LEVEL_VALUES.map((value): ArtSlot => ({ name: levelId(value), label: `Level ${value}`, ...card, docId: levelId(value), place: setField("image") })),
  { name: "ground", label: "Ground of the numbers", ...card, docId: GAME_ID, place: setField("ground") },
  // The board cuts the digits out by their pixels: the sheet is never made smaller
  { name: "digits", label: "Sheet of the digits", ratio: [2750, 700], maxSize: 2750, docId: GAME_ID, place: setField("digits") },
  { name: "life", label: "Life card", ...card, docId: GAME_ID, place: setField("life") },
  { name: "star", label: "Star card", ...card, docId: GAME_ID, place: setField("star") },
  { name: "shuriken", label: "Star, cut out", ratio: [1, 1], maxSize: 640, docId: GAME_ID, place: setField("shuriken") },
  { name: "card-back", label: "Back of the cards", ...card, docId: GAME_ID, place: setField("cardBack") },
  { name: "logo", label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
]
