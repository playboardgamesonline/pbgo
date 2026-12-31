import { type ArtSlot, setField } from "@pbgo/content-kit"
import { aidField, CATEGORIES, MARKER_KEYS, markerField, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "./cards.ts"
import { SETTINGS_ID } from "./settings.ts"

// Every picture the game needs, and where it goes. The art folder is outside the repo and is passed with an absolute `--art-dir`. Only the publisher's files go to a project that players see: SOURCES.md, beside the art, says where each one comes from.

const GAME_ID = "game"

/** A card of the publisher is 5 by 7 */
const CARD_RATIO: [number, number] = [5, 7]

export const ART_SLOTS: ArtSlot[] = [
  ...CARD_LIST.map(
    ({ id, category, value }): ArtSlot => ({ name: id, aliases: [`${category}-${value}`], label: `Face of ${titleOf(CATEGORIES, category)} ${value}`, ratio: CARD_RATIO, maxSize: 1400, docId: id, place: setField("image") }),
  ),
  { name: "card-back", aliases: ["back"], label: "Back of the cards", ratio: CARD_RATIO, maxSize: 1400, docId: GAME_ID, place: setField("cardBack") },
  { name: "motif", label: "Table motif: one seamless repeat", ratio: [1, 1], maxSize: 2048, docId: GAME_ID, place: setField("motif") },
  { name: "score-track", aliases: ["track"], label: "Score track", maxSize: 2400, docId: GAME_ID, place: setField("scoreTrack") },
  ...MARKER_KEYS.map((key): ArtSlot => ({ name: `marker-${key}`, label: `Front of the ${key} marker`, ratio: [1, 1], maxSize: 1024, docId: GAME_ID, place: setField(markerField(key)) })),
  ...MARKER_KEYS.map((key): ArtSlot => ({ name: `aid-${key}`, label: `Reference card of the ${key}, 4 and 5 players`, maxSize: 1400, docId: GAME_ID, place: setField(aidField(key)) })),
  { name: "logo", label: "Logo", maxSize: 1024, docId: SETTINGS_ID, place: setField("logo") },
  { name: "favicon", label: "Favicon", ratio: [1, 1], maxSize: 512, docId: SETTINGS_ID, place: setField("favicon") },
]
