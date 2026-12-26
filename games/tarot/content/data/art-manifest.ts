import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { cardTitle } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { GAME_ID } from "./game.ts"

// Every image the Tarot content needs, and where it goes. A file is named after its slot (`card-spades-12.png`, `card-trump-21.png`, `card-back.png`). The faces of the suits are the public-domain deck of
// Byron Knoll's "Vector Playing Cards" (github.com/notpeter/Vector-Playing-Cards), the knights, the trumps and the excuse wait for the
// Tarot nouveau of Grimaud (1898, public domain: nothing is drawn for the platform, the table shows its stand-in meanwhile); the back is "Playing cards back side" by BdRGames (opengameart.org/content/playing-cards-back-vector-svg, CC0), its design 2, rendered 500 by 727 on the card's white (red). The art
// folder is outside the repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** A face and the back are 500 by 727: the proportions of the deck's SVGs (167.09 by 242.67 points). */
const CARD_RATIO: [number, number] = [500, 727]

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
