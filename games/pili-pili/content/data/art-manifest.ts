import { setField } from "@pbgo/content-kit"
import type { ArtSlot } from "@pbgo/content-kit"
import { CARD_KEYS, CARDS, MISSION_KEYS, MISSIONS, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import { cardId } from "./cards.ts"
import { GAME_ID } from "./game.ts"
import { missionId } from "./missions.ts"
import { SETTINGS_ID } from "./settings.ts"

// Every image the Pili Pili content needs, and where it goes. A file that fills a slot is named after the slot (`card-n-17.png`, `mission-forehead-2.png`, `card-back.png`, `mission-back.png`,
// `pili.png`, `favicon.png`) or after the engine's key alone (`n-17.png`, `joker.png`, `forehead-2.png`), case and underscores aside. The owner's cut cards keep the engine's keys in two folders, `cards/` and
// `missions/`, each with a `back.png`: the seed reads the top level of one folder only, so they are copied into one folder, the backs as `card-back.png` and `mission-back.png`. The art folder is outside the
// repo and is passed with an absolute `--art-dir`. See docs/content-pipeline.md.

/** A card, a Mission card and their backs are 150 by 233 in the owner's cut files: the proportions of the box's cards. */
const CARD_RATIO: [number, number] = [150, 233]

/** One slot per card of the deck: the 55 numbered cards and the Joker, each the only one of its kind. The slot is named after the card's document. */
const cardSlots: ArtSlot[] = CARD_KEYS.map((key) => ({
  name: cardId(key),
  aliases: [key],
  label: key === "joker" ? "Face of the Joker" : `Face of the ${titleOf(CARDS, key) ?? key}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: cardId(key),
  place: setField("image"),
}))

/** One slot per Mission card, named after its document. */
const missionSlots: ArtSlot[] = MISSION_KEYS.map((key) => ({
  name: missionId(key),
  aliases: [key],
  label: `Face of the Mission ${titleOf(MISSIONS, key) ?? key}`,
  ratio: CARD_RATIO,
  maxSize: 1400,
  docId: missionId(key),
  place: setField("image"),
}))

const gameSlots: ArtSlot[] = [
  { name: "card-back", label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "mission-back", label: "Back of the Mission cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("missionBack") },
  // one chili, cut unchanged from the owner's sheet (`pili.png`): the board draws it once per Pili a player holds, in a row under their name
  { name: "pili", label: "Pili (one chili)", maxSize: 1400, docId: GAME_ID, place: setField("piliCounter") },
]

/** The shared `settings.favicon`, the same field as every other game: the same chili, a copy of `pili.png` named `favicon.png` (one file fills one slot). No logo yet: the owner will hand one over */
const settingsSlots: ArtSlot[] = [{ name: "favicon", label: "Favicon", maxSize: 512, docId: SETTINGS_ID, place: setField("favicon") }]

export const ART_SLOTS: ArtSlot[] = [...cardSlots, ...missionSlots, ...gameSlots, ...settingsSlots]
