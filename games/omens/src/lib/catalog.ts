import { CARD_KEYS, type CardKey } from "@omens/engine"

/** The mark of a team: its disc, plain, and in its laurels once the team has won a round */
export type TeamMark = { plain: string | null; laurels: string | null }

/**
 * What the board shows from Sanity: no picture comes from the code. A picture Sanity does not have is `null` and the table draws a stand-in with the missing key on it, so the gap stays in sight. The game reads the published documents only:
 * until the owner publishes the drafts of the seed, every card is a stand-in.
 */
export type ClientCatalog = {
  /** The face of each card: the `image` of the Studio's `card-<key>` */
  faces: Record<CardKey, string | null>
  /** The back of every card: `cardBack` of the `game` document */
  backUrl: string | null
  /** The marks of the teams, in the order of the symbols (`symbolOf`): the star, the moon, the diamond */
  teams: readonly TeamMark[]
  /** The motif of the cloth: `tableMotif` of the `game` document, a square that repeats with no seam */
  motifUrl: string | null
}

const NO_MARK: TeamMark = { plain: null, laurels: null }

/** The catalog when Sanity has not answered: no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(CARD_KEYS.map((key) => [key, null])) as Record<CardKey, string | null>,
  backUrl: null,
  teams: [NO_MARK, NO_MARK, NO_MARK],
  motifUrl: null,
}
