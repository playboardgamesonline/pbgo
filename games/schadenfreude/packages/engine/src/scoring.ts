import { type CardId, cardOf } from "./catalogue"

/** The points: pure functions, never of a state. */

/** A player may reach this total, and is out of the game beyond it: the rulebook's, which a table plays with no `goal` of its own */
export const TARGET = 40

/** What a pile is worth: the sum of its values */
export const pileValue = (pile: readonly CardId[]): number => pile.reduce((sum, card) => sum + cardOf(card).value, 0)

/** Where each seat stands after each round: a marker never goes below 0, so what is lost beyond it is not owed later */
export function trackOf(scores: readonly (readonly number[])[], seats: number): number[][] {
  let totals = Array.from({ length: seats }, () => 0)
  return scores.map((points) => (totals = totals.map((total, seat) => Math.max(0, total + points[seat]!))))
}

/** Somebody went beyond the target: the game ends with the round */
export const isBusted = (total: number, target: number = TARGET): boolean => total > target

/** The seat that alone holds the best total among `seats`, those that share a total being passed over for the next one. Null when every total is shared */
function aloneAt(totals: readonly number[], seats: readonly number[], best: (...values: number[]) => number): number | null {
  const alone = seats.filter((seat) => seats.every((other) => other === seat || totals[other] !== totals[seat]))
  return alone.length === 0 ? null : alone.find((seat) => totals[seat] === best(...alone.map((each) => totals[each]!)))!
}

/**
 * The seat that wins: the highest total that is not beyond the target, or simply the highest when everybody is beyond it. Players tied for the highest are eliminated, and the next one below them wins. Null when nobody wins: every total that counts is shared.
 */
export function winnerOf(totals: readonly number[], target: number = TARGET): number | null {
  const seats = totals.map((_, seat) => seat)
  const inside = seats.filter((seat) => !isBusted(totals[seat]!, target))
  return aloneAt(totals, inside.length === 0 ? seats : inside, Math.max)
}

/** The seat that leads the next round: the lowest total, the players tied for it being ignored for the next lowest. Null when every total is shared: one player is then drawn */
export const nextLeaderOf = (totals: readonly number[]): number | null =>
  aloneAt(
    totals,
    totals.map((_, seat) => seat),
    Math.min,
  )
