import type { Party, RoleKey } from "@secret-hitler/engine"
import { DEFAULT_WORDS, type Vocabulary } from "./words"

/**
 * The picture slots of the table study (`table.md`, Assets), as the game's Sanity project will hold them: the faces and backs of the Policies, the Secret Roles, the Party Memberships and the
 * ballots, the cards under the piles and the boards. None is uploaded yet (the art is the owner's to choose), so each is `null` and the board paints a stand-in that names it.
 */
export type PictureSlot =
  | `policy-${Party}`
  | "policy-back"
  | `role-${RoleKey}`
  | "role-back"
  | `membership-${Party}`
  | "membership-back"
  | "ballot-ja"
  | "ballot-nein"
  | "ballot-back"
  | "pile-draw"
  | "pile-discard"

/** What the board shows from Sanity: the pictures by slot (`null` while one is missing) and the words of the board, in the language asked. */
export type ClientCatalog = {
  pictures: Partial<Record<PictureSlot, string | null>>
  words: Vocabulary
}

/** The catalog until the game has a Sanity project and a `loadGameData`: no picture, and the English drafts of `DEFAULT_WORDS` */
export const DEFAULT_CATALOG: ClientCatalog = { pictures: {}, words: DEFAULT_WORDS }

/** The catalog the server gave, its missing words read in English from `DEFAULT_WORDS` */
export function catalogOf(data: unknown): ClientCatalog {
  const given = data as Partial<ClientCatalog> | undefined
  if (!given) return DEFAULT_CATALOG
  return { pictures: given.pictures ?? {}, words: { ...DEFAULT_WORDS, ...given.words } }
}
