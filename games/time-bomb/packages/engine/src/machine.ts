import { type StepContext, cardOf, closeStep, faceOfId, keyOfId, openStep, playerAt } from "@pbgo/engine-kit"
import { ROLE_CARDS, ROUNDS, type TeamKey, WIRE_CARDS, WIRE_KEYS, type WireCounts, type WireKey, wiresAt } from "./catalogue"
import type { Cut, Ending, RoleFace, State, TimeBombEvent, WireFace } from "./types"

/**
 * The machinery every rule is written with: one step of the game is `open` (a private copy of the state), a few mutations, then `close` (the new state and what happened); what happened is noted with
 * `noteEvent` of the kit. Nothing mutates the state that came in, and nothing draws from `Math.random`.
 */

/** What a step works on: the kit's context for this game. `s` is a copy of the state, to mutate freely; `rng` is the stream of the shuffles, picked up where the last step left it. */
export type Ctx = StepContext<State, TimeBombEvent>

/** A step starts here: a copy of the state to mutate, with the stream of the shuffles picked up where the last step left it. */
export const open = (state: State): Ctx => openStep<State, TimeBombEvent>(state)

/** A step ends here: the stream is saved back into the state, which comes out with what happened. */
export const close = closeStep

// --- Cards

/** The kind of the wire card that holds `id`. */
export function wireKind(s: Pick<State, "wireIds">, id: number): WireKey {
  return keyOfId(s.wireIds, WIRE_CARDS, id)
}

/** The wire card that holds `id`, as a view shows it face up. */
export function wireFace(s: Pick<State, "wireIds">, id: number): WireFace {
  return faceOfId(s.wireIds, WIRE_CARDS, id)
}

/** The role card that holds `id`, as a view shows it face up. */
export function roleFace(s: Pick<State, "roleIds">, id: number): RoleFace {
  const card = ROLE_CARDS[cardOf(s.roleIds, id)]
  if (card === undefined) throw new RangeError(`No role card holds the id ${id}`)
  return { id, team: card.team, face: card.face }
}

/** The team of the player in `seat`, which their role card gives them for the whole game (rulebook, p. 8). */
export function teamOf(s: State, seat: number): TeamKey {
  const role = s.roles[seat]
  if (role === undefined) throw new RangeError(`There is no seat ${seat}`)
  return roleFace(s, role).team
}

/** How many wire cards of each kind `ids` holds. */
export function countKinds(s: Pick<State, "wireIds">, ids: readonly number[]): WireCounts {
  const counts = Object.fromEntries(WIRE_KEYS.map((kind) => [kind, 0])) as WireCounts
  for (const id of ids) counts[wireKind(s, id)] += 1
  return counts
}

// --- The rows of wires in front of the players

/** The row of a seat: the places of the round, an id or `null` once cut. The array of the state, to mutate in a step. */
export function rowOf(s: State, seat: number): (number | null)[] {
  const row = s.wires[seat]
  if (row === undefined) throw new RangeError(`There is no seat ${seat}`)
  return row
}

/** The places of a seat's row that hold a face-down wire, in their order. */
export function placesOf(s: State, seat: number): number[] {
  return rowOf(s, seat).flatMap((wire, place) => (wire === null ? [] : [place]))
}

/** The face-down wires of a seat, in the order of their places. */
export function faceDownOf(s: State, seat: number): number[] {
  return rowOf(s, seat).filter((wire): wire is number => wire !== null)
}

/** The players a seat can cut a wire of: every other player who has a face-down wire left, in seat order (rulebook, p. 10: never one of your own wires). */
export function targetsOf(s: State, seat: number): number[] {
  return s.seats.flatMap((_, other) => (other !== seat && placesOf(s, other).length > 0 ? [other] : []))
}

// --- The wire cutters, the rounds and the end

/** Who holds the wire cutters: the player whose wire was cut last (p. 11), the first player before any cut (p. 9). */
export function holderOf(s: State): number {
  return s.cuts.at(-1)?.seat ?? s.first
}

/**
 * How the game ended, or `null` while it goes on (rulebook, p. 12): the bomb was cut (pp. 6, 11), every defusing wire in play was found (pp. 6, 10), or the fourth round ended with neither. A wire takes
 * effect the moment it is cut, before its round ends, so the last defusing wire on the last cut of the fourth round is a win for the Sherlock team. One wire is cut at a time, so the game ends on the
 * first of the three: nothing is cut after it.
 */
export function endingOf(s: State): Ending | null {
  const n = s.seats.length
  if (s.cuts.some((cut) => wireKind(s, cut.wire) === "bomb")) return "exploded"
  if (defusedOf(s) >= wiresAt(n).defusing) return "defused"
  return s.cuts.length >= ROUNDS * n ? "time" : null
}

export function isOver(s: State): boolean {
  return endingOf(s) !== null
}

/** The team that won, or `null` while the game goes on: the Sherlock team when every defusing wire was found, the Moriarty team when the bomb was cut or the fourth round ended (p. 12). */
export function winnerOf(s: State): TeamKey | null {
  const ending = endingOf(s)
  return ending === null ? null : ending === "defused" ? "sherlock" : "moriarty"
}

/**
 * The round going on, from 1 to 4: a round is as many cuts as there are players (p. 11). Once the game is over no round is dealt any more, so it is the round of the last cut, the last cut of a round
 * included.
 */
export function roundOf(s: State): number {
  const n = s.seats.length
  return isOver(s) ? Math.max(1, Math.ceil(s.cuts.length / n)) : 1 + Math.floor(s.cuts.length / n)
}

/** The cuts of the round going on (or of the one the game ended in), oldest first. */
export function cutsOfRound(s: State): Cut[] {
  return s.cuts.slice((roundOf(s) - 1) * s.seats.length)
}

/** The defusing wires found so far, over the whole game (p. 10). */
export function defusedOf(s: State): number {
  return s.cuts.filter((cut) => wireKind(s, cut.wire) === "defusing").length
}

/** What the player in `seat` was dealt this round, by kind: their face-down wires and their wires cut this round (the reading validated for p. 9). */
export function dealtOf(s: State, seat: number): WireCounts {
  const cut = cutsOfRound(s).flatMap((one) => (one.seat === seat ? [one.wire] : []))
  return countKinds(s, [...faceDownOf(s, seat), ...cut])
}

/** Who the game waits for: the holder of the wire cutters, one player at a time; nobody once the game is over. Public: everybody sees who holds them. */
export function waitingFor(s: State): string[] {
  return isOver(s) ? [] : [playerAt(s.seats, holderOf(s))]
}

/**
 * How far the game has come, for the HUD, from 0 to 100: the wires cut over the most a game can take (four rounds), or the defusing wires found over those in play, whichever is further. The bomb ends a
 * game at any moment, which no count can see coming.
 */
export function progress(s: State): number {
  const n = s.seats.length
  return Math.floor(100 * Math.min(1, Math.max(s.cuts.length / (ROUNDS * n), defusedOf(s) / wiresAt(n).defusing)))
}
