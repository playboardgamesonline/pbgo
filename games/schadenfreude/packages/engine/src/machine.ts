import { type StepContext, openStep, playerAt } from "@pbgo/engine-kit"
import type { CardId } from "./catalogue"
import { isBusted, TARGET, trackOf, winnerOf } from "./scoring"
import { shareOf } from "./trick"
import type { GameEvent, State } from "./types"

/** What every rule is written with: the copy of the state a step works on, and the questions asked of a state. */

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

/** Where each seat stands on the track */
export const totalsOf = (s: Pick<State, "scores" | "seats">): number[] => trackOf(s.scores, s.seats.length).at(-1) ?? s.seats.map(() => 0)

/** The total that a player may reach and not pass: that of the speed of the table, or the rulebook's */
export const targetOf = (s: Pick<State, "goal">): number => s.goal ?? TARGET

/** The round going on has been scored: the table is between two rounds, or the game is over */
export const isScored = (s: Pick<State, "scores" | "round">): boolean => s.scores.length === s.round

export const isOver = (s: State): boolean => isScored(s) && totalsOf(s).some((total) => isBusted(total, targetOf(s)))

/** The table is between two rounds */
export const isBetween = (s: State): boolean => isScored(s) && !isOver(s)

/** The seat that plays now: the leader, then the others clockwise */
export const turnOf = (s: Pick<State, "leader" | "trick" | "seats">): number => (s.leader + s.trick.length) % s.seats.length

/** Public: the player of the turn, and nobody in the break, which its clock ends */
export const waitingFor = (s: State): string[] => (isScored(s) ? [] : [playerAt(s.seats, turnOf(s))])

/** The cards of a trick, as the rules of `trick.ts` read them */
export const cardsOf = (trick: State["trick"]): CardId[] => trick.map((play) => play.card)

/** Who took the last trick, and what they kept */
export function lastTaken(s: State): { seat: number; kept: CardId[] } | null {
  if (s.lastTrick.length === 0) return null
  const { winner, kept } = shareOf(cardsOf(s.lastTrick))
  return { seat: s.lastTrick[winner]!.seat, kept }
}

/** The winners of a finished game, in seat order: one player, or everybody when nobody wins (every total that counts is shared), which the platform counts as a draw */
export function winnersOf(s: State): string[] {
  if (!isOver(s)) return []
  const winner = winnerOf(totalsOf(s), targetOf(s))
  return winner === null ? [...s.seats] : [playerAt(s.seats, winner)]
}

/** How far the game has come, from 0 to 100: the highest total over the target that ends it */
export const progress = (s: State): number => (isOver(s) ? 100 : Math.min(99, Math.round((Math.max(...totalsOf(s)) / targetOf(s)) * 100)))
