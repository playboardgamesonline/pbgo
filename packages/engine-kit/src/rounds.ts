import type { PlayerResult, Results } from "./contract"
import { playerAt } from "./players"

/**
 * Scores over several rounds: the game goes on until somebody reaches a target, then the highest total wins (Flip 7: 200, Love
 * Letter's tokens) or the lowest (Skyjo: 100, 6 nimmt: 66 — there the points are penalties). Totals are arrays in seat order:
 * `totals[seat]` is the total of the seat-th player, so the order never depends on the keys of a stored object.
 */

export type RoundsRule = {
  /** The game ends after the first round that leaves somebody at this total or above (above it, whoever wins). */
  target: number
  /** Who wins when it ends: the highest total (`"high"`) or the lowest (`"low"`). */
  wins: "high" | "low"
  /** When several players share the best total: all of them win (`"shared"`), or one more round is played (`"playOn"`). */
  tie: "shared" | "playOn"
}

function sameSeats(totals: readonly number[], scores: readonly number[]): void {
  if (totals.length !== scores.length) {
    throw new RangeError(`There are ${totals.length} seats but ${scores.length} scores`)
  }
}

/** Adds the scores of a round (one per seat) to the totals so far. */
export function addScores(totals: readonly number[], scores: readonly number[]): number[] {
  sameSeats(totals, scores)
  return totals.map((total, seat) => total + (scores[seat] as number))
}

/**
 * The totals of `seats` players from the scores of each round (`rounds[round][seat]`). A game that stores the round-by-round
 * scores, which the results table shows, derives its totals with this instead of storing them as well.
 */
export function sumRounds(rounds: readonly (readonly number[])[], seats: number): number[] {
  if (!Number.isInteger(seats) || seats < 0) throw new RangeError(`The number of seats is a non-negative integer, got ${String(seats)}`)
  return rounds.reduce<number[]>((totals, scores) => addScores(totals, scores), Array.from({ length: seats }, () => 0))
}

/** The seats that hold the best total, in seat order (all of them when they are tied; none when there is no seat). */
export function leaders(totals: readonly number[], wins: RoundsRule["wins"]): number[] {
  const best = wins === "high" ? Math.max(...totals) : Math.min(...totals)
  return totals.flatMap((total, seat) => (total === best ? [seat] : []))
}

/** The rank of each seat, from 1: players with the same total share a rank and the next one is skipped (1, 2, 2, 4). */
export function ranks(totals: readonly number[], wins: RoundsRule["wins"]): number[] {
  return totals.map((total) => 1 + totals.filter((other) => (wins === "high" ? other > total : other < total)).length)
}

/**
 * Whether the game is over after a round, and who wins (seats in seat order). Over once some total has reached the target; a tie
 * for the best total ends it with every tied player winning (`"shared"`) or does not end it (`"playOn"`: the game goes on until
 * the tie is broken).
 */
export function roundsOutcome(totals: readonly number[], rule: RoundsRule): { over: false } | { over: true; winners: number[] } {
  if (!totals.some((total) => total >= rule.target)) return { over: false }
  const winners = leaders(totals, rule.wins)
  if (winners.length > 1 && rule.tie === "playOn") return { over: false }
  return { over: true, winners }
}

/** What the score of a game over several rounds says of its state, every total computed and none stored */
export type RoundsScore<State> = {
  /** What each seat has from the finished rounds, in seat order */
  totalsOf: (state: State) => number[]
  isOver: (state: State) => boolean
  /** The winners of a finished game, in seat order; nobody while it goes on */
  winnersOf: (state: State) => string[]
  /** How far the game has come, for the HUD: the highest total over the target, from 0 to 100 */
  progress: (state: State) => number
}

/**
 * The score of a game that goes on until a total reaches a target: `rounds` is where the state keeps the scores of its finished rounds (`rounds[round][seat]`) and `rule` when the game ends and who wins, which an option of the table may change.
 */
export function scoreOfRounds<State extends { seats: readonly string[] }>(rounds: (state: State) => readonly (readonly number[])[], rule: (state: State) => RoundsRule): RoundsScore<State> {
  const totalsOf = (state: State) => sumRounds(rounds(state), state.seats.length)
  const outcomeOf = (state: State) => roundsOutcome(totalsOf(state), rule(state))
  return {
    totalsOf,
    isOver: (state) => outcomeOf(state).over,
    winnersOf: (state) => {
      const outcome = outcomeOf(state)
      return outcome.over ? outcome.winners.map((seat) => playerAt(state.seats, seat)) : []
    },
    progress: (state) => Math.min(100, (100 * Math.max(0, ...totalsOf(state))) / rule(state).target),
  }
}

/**
 * The results of a finished game ranked by total: the best first, equal totals sharing a place (`ranks`) in seat order. `detail` gives the lines of the score of a seat; their words are `score.<key>` in the game's Sanity.
 */
export function rankedResults({ seats, totals, wins, winners, detail }: { seats: readonly string[]; totals: readonly number[]; wins: RoundsRule["wins"]; winners: string[]; detail: (seat: number) => PlayerResult["detail"] }): Results {
  const rank = ranks(totals, wins)
  const players = seats.map((playerId, seat) => ({ playerId, total: totals[seat]!, rank: rank[seat]!, detail: detail(seat) }))
  // The sort is stable: a tie keeps the seat order
  return { players: players.sort((a, b) => a.rank - b.rank), winners }
}
