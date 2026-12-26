import { ROLE_KEYS, type RoleKey } from "@the-werewolves-of-millers-hollow/engine"

/**
 * What the board shows from Sanity: no picture comes from the code. A picture Sanity does not have is `null` and the table draws a stand-in with the missing key on it, so the gap stays in sight. The game reads the published documents only: until the owner
 * publishes the drafts of the seed, every card is a stand-in.
 */
export type ClientCatalog = {
  /** The face of each character: the `image` of the Studio's `role-<key>`, `null` while it has none. The official round card, which prints the character's picture, so the board draws nothing over it */
  faces: Record<RoleKey, string | null>
  /** The back of every card: `cardBack` of the `game` document */
  backUrl: string | null
  /** The motif of the cloth: `tableMotif` of the `game` document, a square that repeats with no seam */
  motifUrl: string | null
  /** What a character's card says it does, in the language asked, shown while the card is looked at (the kit's card hint): its name and its effect from the Studio, `null` while the Studio has no effect for it */
  hints: Record<RoleKey, { title: string; text: string } | null>
}

/** The catalog when Sanity has not answered (or the game has no project): no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  faces: Object.fromEntries(ROLE_KEYS.map((key) => [key, null])) as Record<RoleKey, string | null>,
  backUrl: null,
  motifUrl: null,
  hints: Object.fromEntries(ROLE_KEYS.map((key) => [key, null])) as Record<RoleKey, { title: string; text: string } | null>,
}
