import { FACES, TEAM_KEYS, type TeamKey, WIRE_KEYS, type WireKey } from "@time-bomb/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type Vocabulary, WORD_FIELDS } from "./words"

/** The key of a role face, as the Studio names its documents and the art its slots: the team and the number of the face (`sherlock-2`) */
export type RoleKey = `${TeamKey}-${number}`

/** The key of a role face of the engine's catalogue */
export const roleKey = (team: TeamKey, face: number): RoleKey => `${team}-${face}`

/** The eight role faces of the box, the Sherlock team first: the keys the catalog holds a picture for */
export const ROLE_KEYS: RoleKey[] = TEAM_KEYS.flatMap((team) => Array.from({ length: FACES[team] }, (_, index) => roleKey(team, index + 1)))

const byRole = <T>(make: (key: RoleKey) => T) => Object.fromEntries(ROLE_KEYS.map((key) => [key, make(key)])) as Record<RoleKey, T>
const byWire = <T>(make: (key: WireKey) => T) => Object.fromEntries(WIRE_KEYS.map((key) => [key, make(key)])) as Record<WireKey, T>
const byTeam = <T>(make: (key: TeamKey) => T) => Object.fromEntries(TEAM_KEYS.map((key) => [key, make(key)])) as Record<TeamKey, T>

/**
 * What the board shows from Sanity: no text and no picture comes from the code. A text Sanity does not have reads `[missing: <key>]`; a picture it does not have is `null` and the table draws a stand-in (a card) or a plain placeholder (the token,
 * the mat), so what is missing stays in sight instead of being covered by a copy kept here.
 */
export type ClientCatalog = {
  /** The face of each role card, by its team and face (`sherlock-1` … `moriarty-3`): the `image` of its `roleCard` document, `null` while it has none */
  roles: Record<RoleKey, string | null>
  /** The face of each kind of wire card: the `image` of its `wireCard` document */
  wires: Record<WireKey, string | null>
  /** The back of the role cards and the back of the wire cards: `roleCardBack` and `wireCardBack` of the `game` document */
  roleBackUrl: string | null
  wireBackUrl: string | null
  /** The wire cutters token, cut out on a transparent ground: `wireCutters` of the `game` document */
  wireCuttersUrl: string | null
  /** The mat laid in the middle of the table: `mat` of the `game` document */
  matUrl: string | null
  /** The name of each team and of each kind of wire card, in the language asked: the `name` of its document */
  teams: Record<TeamKey, string>
  wireNames: Record<WireKey, string>
  /** The words of the board (`WORD_FIELDS`), in the language asked */
  words: Vocabulary
}

/** The catalog when Sanity has not answered (or the game has no project): every text is a visible marker and there is no picture. */
export const MISSING_CATALOG: ClientCatalog = {
  roles: byRole(() => null),
  wires: byWire(() => null),
  roleBackUrl: null,
  wireBackUrl: null,
  wireCuttersUrl: null,
  matUrl: null,
  teams: byTeam((key) => missing(`teams.${key}.name`)),
  wireNames: byWire((key) => missing(`wireCards.${key}.name`)),
  words: Object.fromEntries(WORD_FIELDS.map((field) => [field, missing(field)])) as Vocabulary,
}
