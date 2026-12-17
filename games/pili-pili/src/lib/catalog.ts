import { CARD_KEYS, type CardKey, MISSION_KEYS, type MissionKey } from "@pili-pili/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** One value for each of the 56 cards, by their key in the engine's catalogue (`n-1` … `n-55`, `joker`) */
const byCard = <T>(make: (key: CardKey) => T) => Object.fromEntries(CARD_KEYS.map((key) => [key, make(key)])) as Record<CardKey, T>

/** One value for each of the 36 Mission cards, by their key in the engine (`pass-1-cw-3`, `forehead-2`…) */
const byMission = <T>(make: (key: MissionKey) => T) => Object.fromEntries(MISSION_KEYS.map((key) => [key, make(key)])) as Record<MissionKey, T>

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in (the number of
 * the card in its corners), so what is missing stays in sight instead of being covered by a copy kept here.
 */
export type ClientCatalog = {
  /** The face of each card, by its key in the engine's catalogue: the `image` of the `card` document in Sanity whose game key it is, `null` while it has none */
  faces: Record<CardKey, string | null>
  /** The back of the 56 cards: `cardBack` of the `game` document */
  backUrl: string | null
  /** Each Mission card, by its key in the engine: its face (the `image` of the `mission` document whose game key it is), its name and what it does, in the language asked */
  missions: Record<MissionKey, { face: string | null; name: string; effect: string }>
  /** The back of the Mission cards: `missionBack` of the `game` document */
  missionBackUrl: string | null
  /** One Pili, a chili: `piliCounter` of the `game` document, drawn once per Pili under each player's name (`null` while it has none: the plates write the count) */
  piliUrl: string | null
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: byCard(() => null),
  backUrl: null,
  missions: byMission((key) => ({ face: null, name: missing(`missions.${key}.name`), effect: missing(`missions.${key}.effect`) })),
  missionBackUrl: null,
  piliUrl: null,
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
