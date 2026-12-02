import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { BONUS_TILE_NUMBERS, RANKS, SUIT_EXTENSION, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { BonusTileNumber, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"
import { bonusTileId } from "./bonus-tiles.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { suitId } from "./suits.ts"

// Every image the Hanabi content takes, and where it goes. A file fills a slot by the slot's name (`card-red-3.svg`, `pictogram-blue.svg`, `mat.svg`…) or by the name it has in the owner's
// material (`_ASSETS/catalog/games/hanabi`), case and underscores aside: `CARD_RED_3.svg`, `PICTOGRAM_SNOWFLAKE.svg`, `BACKGROUND_HANABI.svg`, `TOKEN_CLUE_TOP.png` fill their slots as they are
// (see docs/content-pipeline.md). The slots of the two card expansions and of 5 Flamboyants are there for the day their art is placed; the 3D models are files, dropped on their fields in the Studio.

/** A card face is 350 × 1000, the owner's faces and back. */
const CARD_RATIO: [number, number] = [7, 20]

/** The pictogram printed on the cards of each colour (the owner's `pictograms/PICTOGRAM_<name>.svg`), and the two pictures that stand for the colours of the expansions (`tokens/TOKEN_<name>.png`). */
const PICTOGRAM_FILES: Record<SuitKey, string[]> = {
  white: ["pictogram-cloud"],
  red: ["pictogram-dragonfly"],
  blue: ["pictogram-snowflake"],
  yellow: ["pictogram-sakura"],
  green: ["pictogram-fan"],
  multi: ["pictogram-rainbow", "token-multicolor"],
  black: ["token-black"],
}

/** The owner's file name of the multicolor faces (`CARD_MULTICOLOR_<n>.svg`), and the older `rainbow` name. */
const SUIT_FILE_NAMES: Partial<Record<SuitKey, string[]>> = { multi: ["rainbow", "multicolor"] }

/** The owner's file names of the six tiles (`CARD_BONUS_<effect>`), by tile number. */
const BONUS_FILES: Record<BonusTileNumber, string> = {
  1: "card-bonus-clue",
  2: "card-bonus-mistake-clue",
  3: "card-bonus-color-info",
  4: "card-bonus-value-info",
  5: "card-bonus-discard-to-deck",
  6: "card-bonus-discard-to-play",
}

const fromBox = (suit: SuitKey) => (SUIT_EXTENSION[suit] === "base" ? "" : SUIT_EXTENSION[suit] === "avalanche" ? " (Avalanche of Colors)" : " (Black Powder)")

const pictogramSlots: ArtSlot[] = SUIT_KEYS.map((suit) => ({
  name: `pictogram-${suit}`,
  aliases: PICTOGRAM_FILES[suit],
  label: `Pictogram of the ${suit} cards${fromBox(suit)}`,
  maxSize: 512,
  docId: suitId(suit),
  place: setField("pictogram"),
}))

/** The firework bursts of the owner's `decorations/`: one for each colour of the base game, none for the expansions. */
const fireworkSlots: ArtSlot[] = SUIT_KEYS.filter((suit) => SUIT_EXTENSION[suit] === "base").map((suit) => ({
  name: `firework-${suit}`,
  aliases: [`decoration-firework-${suit}`],
  label: `Firework burst of the ${suit} cards`,
  maxSize: 1024,
  docId: suitId(suit),
  place: setField("firework"),
}))

const cardSlots: ArtSlot[] = SUIT_KEYS.flatMap((suit) =>
  RANKS.map((rank) => ({
    name: `card-${suit}-${rank}`,
    aliases: SUIT_FILE_NAMES[suit]?.map((name) => `card-${name}-${rank}`),
    label: `Face of the ${suit} ${rank}${fromBox(suit)}`,
    ratio: CARD_RATIO,
    maxSize: 1400,
    docId: cardId(suit, rank),
    place: setField("card"),
  })),
)

const gameSlots: ArtSlot[] = [
  { name: "card-back", label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "mat", aliases: ["background-hanabi"], label: "Game mat, the night sky", maxSize: 2400, docId: GAME_ID, place: setField("mat") },
  { name: "mat-fireworks", aliases: ["background-hanabi-fireworks"], label: "Game mat with the five fireworks", maxSize: 2400, docId: GAME_ID, place: setField("matFireworks") },
  { name: "torii", aliases: ["decoration-torii"], label: "Torii, the gate of the card back", maxSize: 1024, docId: GAME_ID, place: setField("torii") },
  { name: "clue-token", aliases: ["token-clue-top"], label: "Clue token, seen from above", maxSize: 1024, docId: GAME_ID, place: setField("clueToken") },
  { name: "mistakes", aliases: ["token-mistakes"], label: "Mistakes: the three Error tiles in their four states", maxSize: 1400, docId: GAME_ID, place: setField("mistakes") },
]

const bonusSlots: ArtSlot[] = BONUS_TILE_NUMBERS.map((number) => ({
  name: `bonus-${number}`,
  aliases: [BONUS_FILES[number]],
  label: `Bonus tile ${number} (5 Flamboyants)`,
  maxSize: 800,
  docId: bonusTileId(number),
  place: setField("icon"),
}))

export const ART_SLOTS: ArtSlot[] = [...pictogramSlots, ...fireworkSlots, ...cardSlots, ...gameSlots, ...bonusSlots]
