import { CARD_KEYS, type CardKey } from "@omens/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS, type Words } from "./words"

/** The card of a team, both sides: plain, and in its laurels, turned up once the team has won a round; and its symbol alone, which stands beside its score */
export type TeamCard = { plain: string | null; laurels: string | null; mark: string | null }

/**
 * What the board shows from Sanity: no picture and no word comes from the code. A word Sanity does not have reads `[missing: <key>]`; a picture Sanity does not have is `null` and the table draws a stand-in with the missing key on it, so the gap stays in sight. The game reads the published documents only:
 * until the owner publishes the drafts of the seed, every card is a stand-in and every word a marker.
 */
export type ClientCatalog = {
  /** The face of each card: the `image` of the Studio's `card-<key>` */
  faces: Record<CardKey, string | null>
  /** The back of every card: `cardBack` of the `game` document */
  backUrl: string | null
  /** The cards of the teams, in the order of the symbols (`symbolOf`): the star, the moon, the diamond */
  teams: readonly TeamCard[]
  /** The motif of the cloth: `tableMotif` of the `game` document, a square that repeats with no seam */
  motifUrl: string | null
  /** The words of the board and of the cards, in the language asked */
  words: Words
}

const NO_CARD: TeamCard = { plain: null, laurels: null, mark: null }

/** The catalog when Sanity has not answered: no picture, and every word a visible marker. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(CARD_KEYS.map((key) => [key, null])) as Record<CardKey, string | null>,
  backUrl: null,
  teams: [NO_CARD, NO_CARD, NO_CARD],
  motifUrl: null,
  words: {
    ...(Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary),
    cards: Object.fromEntries(CARD_KEYS.map((key) => [key, { name: missing(`card-${key}`), text: missing("effect") }])) as Words["cards"],
  },
}
