import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { cardTitle } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { GAME_ID } from "./game.ts"

// Every image the Tarot content needs, and where it goes. A file is named after its slot (`card-spades-12.jpg`, `card-trump-21.jpg`, `card-back.jpg`). The 78 faces and
// the back are the owner's choice (2026-12-26): the Tarot "La Ducale" of J.-M. Simon (Tarot nouveau, "Tarot Spécial Cercle"), from the
// collector's scans of gkards.com (deck 000294). Protected art: the files live in the game's Sanity project only, never in this repo. The art
// folder is outside the repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** A face and the back are 709 by 1335: the scans of the Ducale deck (a French tarot card is 60 by 113 mm). */
const CARD_RATIO: [number, number] = [709, 1335]

const cardSlots: ArtSlot[] = CARD_LIST.map(({ suit, rank, id }) => ({
  name: id,
  label: `Face of the ${cardTitle(suit, rank)}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
]

export const ART_SLOTS: ArtSlot[] = [...cardSlots, ...gameSlots]
