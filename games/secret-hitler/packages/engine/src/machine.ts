import { type StepContext, cardOf, closeStep, faceOfId, keyOfId, nextSeat, openStep, pendingSubmissions, playerAt, reissueIds, seatOf } from "@pbgo/engine-kit"
import { FASCIST_TRACK, HITLER_KNOWS_FASCISTS_UP_TO, HITLER_ZONE, LIBERAL_TRACK, POLICY_CARDS, type Party, type Power, ROLE_CARDS, type RoleKey, VETO_AT, partyOf } from "./catalogue"
import { TERM_LIMITS_COUNT_LIVING, TERM_LIMITS_EASE_AT } from "./readings"
import type { Ending, PolicyFace, RoleFace, SecretHitlerEvent, State } from "./types"

/**
 * The machinery every rule is written with: a step is `open` (a private copy of the state, with its two streams), a few mutations, then `close` (the new state and what happened, noted with
 * `noteEvent` of the kit). Nothing mutates the state that came in, and nothing draws from `Math.random`. Everything else here reads the state.
 */

/** What a step works on: `s` is a copy of the state, `rng` the stream of the shuffles and `idsRng` the side stream of the ids, picked up where the last step left them. */
export type Ctx = StepContext<State, SecretHitlerEvent, "rng" | "idsRng">

export const open = (state: State): Ctx => openStep<State, SecretHitlerEvent, "rng" | "idsRng">(state, ["rng", "idsRng"])

export const close = closeStep

// --- Cards

/** The role of the role card that holds `id`. */
export function roleOfId(s: Pick<State, "roleIds">, id: number): RoleKey {
  return keyOfId(s.roleIds, ROLE_CARDS, id)
}

export function roleFace(s: Pick<State, "roleIds">, id: number): RoleFace {
  if (cardOf(s.roleIds, id) < 0) throw new RangeError(`No role card holds the id ${id}`)
  return { id, role: roleOfId(s, id) }
}

/** The role of the player in `seat`. */
export function roleOf(s: State, seat: number): RoleKey {
  const id = s.roles[seat]
  if (id === undefined) throw new RangeError(`There is no seat ${seat}`)
  return roleOfId(s, id)
}

/** The team of the player in `seat`: Hitler is on the Fascist team (p. 2). */
export function teamOf(s: State, seat: number): Party {
  return partyOf(roleOf(s, seat))
}

export function hitlerSeat(s: State): number {
  const seat = s.seats.findIndex((_, i) => roleOf(s, i) === "hitler")
  if (seat < 0) throw new RangeError("Every table deals Hitler")
  return seat
}

export function policyParty(s: Pick<State, "policyIds">, id: number): Party {
  return keyOfId(s.policyIds, POLICY_CARDS, id)
}

export function policyFace(s: Pick<State, "policyIds">, id: number): PolicyFace {
  return faceOfId(s.policyIds, POLICY_CARDS, id)
}

/** The Policies of `ids` get new ids that nobody has seen, in the same order (they go back into hiding: a reshuffle). */
export function reissuePolicies(ctx: Ctx, ids: readonly number[]): number[] {
  const { ids: table, fresh } = reissueIds(ctx.s.policyIds, ids, ctx.idsRng)
  ctx.s.policyIds = table
  return fresh
}

// --- The table

export function isAlive(s: State, seat: number): boolean {
  return !s.executed.includes(seat)
}

/** The living seats, in seat order. */
export function livingSeats(s: State): number[] {
  return s.seats.flatMap((_, seat) => (isAlive(s, seat) ? [seat] : []))
}

/**
 * The next Presidential Candidate after `from`, clockwise (p. 3). OPEN POINT "The rotation skips the executed" (to validate): an executed player is passed over, since they may not run for office (p. 5).
 */
export function nextCandidate(s: State, from: number): number {
  const seat = nextSeat(s.seats.length, from, (other) => !isAlive(s, other))
  if (seat === null) throw new RangeError("A game always has living players")
  return seat
}

/**
 * The seats term-limited at this nomination (p. 3): the last elected President and Chancellor; with five players or fewer in the game, the Chancellor only (p. 4). OPEN POINT "Five players or fewer
 * alive" (to validate): `TERM_LIMITS_COUNT_LIVING` counts the living players.
 */
export function termLimited(s: State): number[] {
  if (s.lastElected === null) return []
  const inGame = TERM_LIMITS_COUNT_LIVING ? livingSeats(s).length : s.seats.length
  return inGame <= TERM_LIMITS_EASE_AT ? [s.lastElected.chancellor] : [s.lastElected.president, s.lastElected.chancellor]
}

/** The players the Presidential Candidate may nominate, in seat order: any other living player who is not term-limited (pp. 3-5). */
export function eligibleChancellors(s: State): number[] {
  const barred = termLimited(s)
  return livingSeats(s).filter((seat) => seat !== s.president && !barred.includes(seat))
}

/**
 * The players a power may choose, in seat order. OPEN POINT "Who a power may choose" (to validate): another living player; Investigate Loyalty also refuses a player already investigated (p. 5), and a
 * Special Election may choose a term-limited player (p. 5). The Policy Peek chooses nobody.
 */
export function powerTargets(s: State, power: Power): number[] {
  if (power === "peek") return []
  const others = livingSeats(s).filter((seat) => seat !== s.president)
  return power === "investigate" ? others.filter((seat) => !s.investigations.some((one) => one.target === seat)) : others
}

/** Fascist Policies enacted, by a government or by the Election Tracker: the thresholds count them all (OPEN POINT "Policies the tracker enacts and the thresholds", to validate). */
export function fascistCount(s: State): number {
  return s.fascist.length
}

/** The veto is unlocked once five Fascist Policies are enacted (p. 6). */
export function vetoUnlocked(s: State): boolean {
  return fascistCount(s) >= VETO_AT
}

/** Hitler elected Chancellor wins for the Fascists once three Fascist Policies are enacted (p. 4). */
export function inDangerZone(s: State): boolean {
  return fascistCount(s) >= HITLER_ZONE
}

// --- Who knows what

/**
 * The seats whose roles the night shows to the player in `seat` (p. 3), in seat order: a Fascist sees the other Fascists and Hitler; Hitler sees the Fascists at 5 and 6 players, no one from 7 on; a
 * Liberal sees no one.
 */
export function knownSeats(s: State, seat: number): number[] {
  const role = roleOf(s, seat)
  const n = s.seats.length
  if (role === "liberal" || (role === "hitler" && n > HITLER_KNOWS_FASCISTS_UP_TO)) return []
  return s.seats.flatMap((_, other) => (other !== seat && teamOf(s, other) === "fascist" ? [other] : []))
}

// --- The end

export function isOver(s: State): boolean {
  return s.ending !== null
}

/** The team that wins with `ending` (pp. 2, 4-5). */
export function winnerOf(ending: Ending): Party {
  return ending === "liberalPolicies" || ending === "hitlerExecuted" ? "liberal" : "fascist"
}

/** The players of the winning team, in seat order, once the game is over. */
export function winnersOf(s: State): string[] {
  if (s.ending === null) return []
  const winner = winnerOf(s.ending)
  return s.seats.filter((_, seat) => teamOf(s, seat) === winner)
}

// --- Who the game waits for

/** The seat that acts now, for every phase that waits for one player. */
function actorOf(s: State): number | null {
  switch (s.phase) {
    case "nominate":
    case "president":
    case "veto":
    case "investigate":
    case "specialElection":
    case "peek":
    case "execution":
      return s.president
    case "chancellor":
      return s.chancellor
    default:
      return null
  }
}

/**
 * Who the game waits for, in seat order: every living player who has not voted during a vote (public: who has voted is seen at the table, never how), else the one player whose office acts now;
 * nobody once the game is over.
 */
export function waitingFor(s: State): string[] {
  if (s.phase === "over") return []
  if (s.phase === "vote") return pendingSubmissions(s.votes, s.seats)
  const seat = actorOf(s)
  return seat === null ? [] : [playerAt(s.seats, seat)]
}

/** The seat of `playerId` at the table, or -1. */
export function seatIn(s: State, playerId: string): number {
  return seatOf(s.seats, playerId)
}

/**
 * How far the game has come, for the HUD, from 0 to 100: the further of the two tracks toward its win (five Liberal, six Fascist Policies). An execution or an election can end it at any moment,
 * which no count can see coming.
 */
export function progress(s: State): number {
  return Math.floor(100 * Math.min(1, Math.max(s.liberal.length / LIBERAL_TRACK, s.fascist.length / FASCIST_TRACK)))
}
