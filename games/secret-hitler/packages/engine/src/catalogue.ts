/**
 * Secret Hitler: the box as data (rules spec `docs/games/secret-hitler/rules.md`, Components and Setup). Constant and never stored: the state holds the ids the cards hold and this file says what
 * they are. Page numbers are the rulebook's (the PDF's own, the cover being page 1).
 */

export const MIN_PLAYERS = 5
export const MAX_PLAYERS = 10

/** The three Secret Roles (p. 2). Hitler is on the Fascist team. */
export const ROLE_KEYS = ["liberal", "fascist", "hitler"] as const
export type RoleKey = (typeof ROLE_KEYS)[number]

/** The two parties: the teams, the Party Membership cards and the Policies (p. 2). */
export const PARTY_KEYS = ["liberal", "fascist"] as const
export type Party = (typeof PARTY_KEYS)[number]

/** The party of a role: what its Party Membership card says, Fascist for Hitler (p. 2). */
export function partyOf(role: RoleKey): Party {
  return role === "liberal" ? "liberal" : "fascist"
}

/** The Secret Role cards of the box, in catalogue order: 6 Liberals, 3 Fascists and Hitler (p. 2, the split the table of 10 players needs). `ROLE_CARDS[i]` is the role of the card at index `i`. */
export const ROLE_CARDS: readonly RoleKey[] = [...Array<RoleKey>(6).fill("liberal"), ...Array<RoleKey>(3).fill("fascist"), "hitler"]

/** The Policy tiles of the box, in catalogue order: 6 Liberal and 11 Fascist (p. 2). */
export const POLICY_CARDS: readonly Party[] = [...Array<Party>(6).fill("liberal"), ...Array<Party>(11).fill("fascist")]

/** The roles dealt at each table size (p. 2). */
const ROLES_AT: Record<number, Record<RoleKey, number>> = {
  5: { liberal: 3, fascist: 1, hitler: 1 },
  6: { liberal: 4, fascist: 1, hitler: 1 },
  7: { liberal: 4, fascist: 2, hitler: 1 },
  8: { liberal: 5, fascist: 2, hitler: 1 },
  9: { liberal: 5, fascist: 3, hitler: 1 },
  10: { liberal: 6, fascist: 3, hitler: 1 },
}

/** How many of each role a table of `n` players deals (p. 2). */
export function rolesAt(n: number): Record<RoleKey, number> {
  const roles = ROLES_AT[n]
  if (roles === undefined) throw new RangeError(`Secret Hitler is played by ${MIN_PLAYERS} to ${MAX_PLAYERS}, not ${n}`)
  return roles
}

/** The indexes in `ROLE_CARDS` of the role cards a table of `n` players uses: the first cards of each role. */
export function roleCardsAt(n: number): number[] {
  const wanted = rolesAt(n)
  return ROLE_KEYS.flatMap((role) => {
    const cards = ROLE_CARDS.flatMap((key, index) => (key === role ? [index] : []))
    return cards.slice(0, wanted[role])
  })
}

/** At 5 and 6 players Hitler knows the Fascist; from 7 players on Hitler knows no one (p. 3). */
export const HITLER_KNOWS_FASCISTS_UP_TO = 6

/** Liberal Policies that win for the Liberals (p. 2): the spaces of the Liberal track. */
export const LIBERAL_TRACK = 5
/** Fascist Policies that win for the Fascists (p. 2): the spaces of a Fascist track. */
export const FASCIST_TRACK = 6
/** Fascist Policies enacted from which Hitler elected Chancellor wins for the Fascists (p. 4). */
export const HITLER_ZONE = 3
/** Fascist Policies enacted from which a Legislative Session may end in a veto (p. 6). */
export const VETO_AT = 5
/** Failed governments in a row that throw the country into chaos: the top Policy is enacted (p. 4). */
export const TRACKER_LIMIT = 3
/** Policies the President draws in a Legislative Session, and the fewest the deck holds before it is reshuffled (pp. 4-5). */
export const SESSION_DRAW = 3
/** Policies the Policy Peek shows (p. 5). */
export const PEEK_COUNT = 3

/** The four Presidential Powers (p. 5). */
export const POWER_KEYS = ["investigate", "specialElection", "peek", "execution"] as const
export type Power = (typeof POWER_KEYS)[number]

/** The three Fascist tracks, by the range of players they serve (p. 2). */
export type TrackKey = "small" | "medium" | "large"

/**
 * OPEN POINT "The powers of the Fascist tracks" (to validate): the rulebook names the powers (p. 5) but not the space each sits on; these are the boards of the publisher's print-and-play file. Index
 * 0 is the first space, the power the Fascist Policy enacted there grants; the sixth space wins and grants nothing, so it is not listed. Change a power here and nothing else moves.
 */
export const FASCIST_TRACKS: Record<TrackKey, readonly (Power | null)[]> = {
  // 5-6 players
  small: [null, null, "peek", "execution", "execution"],
  // 7-8 players
  medium: [null, "investigate", "specialElection", "execution", "execution"],
  // 9-10 players
  large: ["investigate", "investigate", "specialElection", "execution", "execution"],
}

/** OPEN POINT "The boards" (to validate): the table plays one Liberal track and the one Fascist track of its size (p. 2). */
export function trackOf(n: number): TrackKey {
  rolesAt(n)
  return n <= 6 ? "small" : n <= 8 ? "medium" : "large"
}

/** The power that the `count`th Fascist Policy enacted (from 1) grants at a table of `n` players, or `null`. */
export function powerAt(n: number, count: number): Power | null {
  return FASCIST_TRACKS[trackOf(n)][count - 1] ?? null
}
