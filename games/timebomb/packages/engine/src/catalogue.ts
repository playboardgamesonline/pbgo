/**
 * The cards of TimeBomb, as data (rulebook, p. 3), and the ones a table uses (pp. 8-9).
 *
 * - `TEAM_KEYS` and `WIRE_KEYS`: the keys are a contract. They are the keys of the `team` and `wireCard` documents of the Sanity Studio (`apps/studio/schemaTypes/constants.ts`), what a view says and
 *   what the art files are named after, read as they are with no mapping. Append only, never rename. `content/parity/engine.test.ts` keeps both sides equal.
 * - `ROLE_CARDS`: the 8 role cards of the box, one for each face: a team and the number of its face, the Studio's `role-card-<team>-<face>`. A role card is its index here.
 * - `WIRE_CARDS`: the 40 wire cards of the box, kind by kind. A wire card is its index here.
 * - The tables of pp. 8 and 9: the role cards and the wire cards a table uses. The others stay in the box and take no part in the game.
 *
 * A card is never stored as its index (lean state, PLT-45): the state holds the opaque id each index holds (`roleIds`, `wireIds` of the state).
 */

/** The two teams, the Sherlock team first as the rulebook lists them (pp. 3-5): its players want to defuse the bomb, those of the Moriarty team want it to explode. */
export const TEAM_KEYS = ["sherlock", "moriarty"] as const
export type TeamKey = (typeof TEAM_KEYS)[number]

/** The role cards of each team in the box, one for each face, numbered from 1 (p. 3): five on the Sherlock team (blue), three on the Moriarty team (red). A face has no effect on the game. */
export const FACES: Readonly<Record<TeamKey, number>> = { sherlock: 5, moriarty: 3 }

/** A role card: the team it puts its player in for the whole game, and the number of its face. */
export type RoleCard = { team: TeamKey; face: number }

/** The 8 role cards of the box, the Sherlock team first, the faces of a team in the order of their numbers: the order of the Studio's role cards. */
export const ROLE_CARDS: readonly RoleCard[] = TEAM_KEYS.flatMap((team) => Array.from({ length: FACES[team] }, (_, index) => ({ team, face: index + 1 })))

/** The three kinds of wire card, in the order of the rulebook (pp. 3, 6): the safe wire, which does nothing; the defusing wire, which the Sherlock team looks for; the bomb. */
export const WIRE_KEYS = ["safe", "defusing", "bomb"] as const
export type WireKey = (typeof WIRE_KEYS)[number]

/** How many wire cards of each kind. */
export type WireCounts = Record<WireKey, number>

/** The copies of each kind in the box (p. 3): 31 safe wires, 8 defusing wires and the bomb, 40 wire cards. */
export const WIRES: Readonly<WireCounts> = { safe: 31, defusing: 8, bomb: 1 }

/** The 40 wire cards of the box, kind by kind in the order of `WIRE_KEYS`: a wire card is its index here. */
export const WIRE_CARDS: readonly WireKey[] = WIRE_KEYS.flatMap((kind) => Array.from({ length: WIRES[kind] }, () => kind))

/** The game seats 4 to 8 players (pp. 8-9). */
export const MIN_PLAYERS = 4
export const MAX_PLAYERS = 8

/** The wire cards each player is dealt at the start of the game (p. 9); a new round deals them one fewer (p. 11). */
export const WIRES_PER_PLAYER = 5

/** A game lasts four rounds at the most (p. 10). */
export const ROUNDS = 4

/**
 * The role cards a table prepares, by team (p. 8, whose table prints the rows of 4 and 5 players as one, and those of 7 and 8). At 4 and 7 players that is one card more than there are players: the card left over
 * is set aside face down, unseen, so that nobody can be sure how many players are on the Moriarty team.
 */
const ROLES_AT: Readonly<Record<number, Readonly<Record<TeamKey, number>>>> = {
  4: { sherlock: 3, moriarty: 2 },
  5: { sherlock: 3, moriarty: 2 },
  6: { sherlock: 4, moriarty: 2 },
  7: { sherlock: 5, moriarty: 3 },
  8: { sherlock: 5, moriarty: 3 },
}

/** The wire cards a table uses, by kind (p. 9): as many defusing wires as there are players, always the one bomb, and the safe wires that make five wire cards for each player. */
const WIRES_AT: Readonly<Record<number, Readonly<WireCounts>>> = {
  4: { safe: 15, defusing: 4, bomb: 1 },
  5: { safe: 19, defusing: 5, bomb: 1 },
  6: { safe: 23, defusing: 6, bomb: 1 },
  7: { safe: 27, defusing: 7, bomb: 1 },
  8: { safe: 31, defusing: 8, bomb: 1 },
}

/** The row of a table of the booklet for `players`. A table the game does not seat is a bug of the game, never a player's mistake: `setup` refuses it first. */
function rowFor<T>(table: Readonly<Record<number, T>>, players: number): T {
  const row = Object.hasOwn(table, players) ? table[players] : undefined
  if (row === undefined) throw new RangeError(`There is no game of ${players} players: the booklet has ${MIN_PLAYERS} to ${MAX_PLAYERS}`)
  return row
}

/** The role cards a table of `players` prepares, by team (p. 8). */
export function rolesAt(players: number): Readonly<Record<TeamKey, number>> {
  return rowFor(ROLES_AT, players)
}

/** How many role cards a table of `players` sets aside, unseen: one at 4 and 7 players, none at the other tables (p. 8). */
export function setAsideAt(players: number): number {
  const prepared = rolesAt(players)
  return TEAM_KEYS.reduce((sum, team) => sum + prepared[team], 0) - players
}

/** The wire cards a table of `players` uses, by kind (p. 9). */
export function wiresAt(players: number): Readonly<WireCounts> {
  return rowFor(WIRES_AT, players)
}

/** The role cards of a team, as indices of `ROLE_CARDS`, in the order of their faces. */
export function roleCardsOf(team: TeamKey): number[] {
  return ROLE_CARDS.flatMap((card, index) => (card.team === team ? [index] : []))
}

/**
 * The wire cards a table of `players` deals, as indices of `WIRE_CARDS`: the first cards of each kind, as many as the table of p. 9 says (the cards of a kind are alike, so which of them stay in the box
 * makes no difference).
 */
export function wiresInPlay(players: number): number[] {
  const counts = wiresAt(players)
  return WIRE_KEYS.flatMap((kind) => {
    const first = WIRE_CARDS.indexOf(kind)
    return Array.from({ length: counts[kind] }, (_, index) => first + index)
  })
}
