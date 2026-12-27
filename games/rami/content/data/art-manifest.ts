import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { RANK_CHOICES, SUITS, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { GAME_ID } from "./game.ts"

// Every image the Rami content needs, and where it goes. A file is named after its slot (`card-spades-12.jpg`, `card-back.jpg`). The faces, its two jokers and the back are
// the owner's choice (2026-12-27): the 54 cards "La Ducale" of J.-M. Simon (French pattern), from the collector's scans of gkards.com (deck
// 000168), the same house as the Tarot's. Protected art: the files live in the game's Sanity project only, never in this repo. The art folder is
// outside the repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** A face and the back are 653 by 995: the scans of the Ducale deck. */
const CARD_RATIO: [number, number] = [653, 995]

const cardSlots: ArtSlot[] = CARD_LIST.map(({ suit, rank, id }) => ({
  name: id,
  label: `Face of the ${titleOf(RANK_CHOICES, rank) ?? rank} of ${titleOf(SUITS, suit) ?? suit}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: id,
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "card-joker-black", label: "Face of the black joker", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("jokerBlack") },
  { name: "card-joker-red", label: "Face of the red joker", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("jokerRed") },
  { name: "mat", label: "Table mat (optional)", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
]

export const ART_SLOTS: ArtSlot[] = [...cardSlots, ...gameSlots]
