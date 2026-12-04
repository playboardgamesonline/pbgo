/**
 * The cards of an opponent's hand, named. The view says how many cards a hand holds and no more, so the backs are named by a rule, as the kit's `HeldHand` names its own (`heldKeysFor`); but a card of Trio leaves a hand from either end and comes back to the end
 * it left (leaflet p. 4: the lowest or the highest card is revealed, and a card that goes back returns to its place in the sorted hand), where `HeldHand` gives a card from its left end only and takes new ones at its right. So the board keeps the names itself
 * (a gap of the kit, in the plan): the cards that stay keep their names and glide, the one revealed from an end is the one that leaves that end, and a card that comes back is named after the card it is (`card-<id>`, which the view gives while it is on show),
 * so that the table flies it from where it lay face up to its end of the hand.
 */

/** The names of the cards of a hand, from its lowest end to its highest, with what they were drawn for: how many cards the hand holds as drawn and how many are out of it at each end (face up in front of the player) */
export type FanKeys = { keys: readonly string[]; count: number; low: number; high: number; next: number }

/** A hand that holds nothing yet */
export const NO_FAN: FanKeys = { keys: [], count: 0, low: 0, high: 0, next: 0 }

/** A hand as it is drawn: how many cards it holds, and how many of its cards lie face up in front of the player, out of its lowest end and out of its highest */
export type FanTarget = { count: number; low: number; high: number }

/** The names of the cards that come back to the hand when they are known, in the order they were revealed: the low end's (the first revealed was the lowest) and the high end's (the first revealed was the highest) */
export type Returning = { low: readonly string[]; high: readonly string[] }

const NONE: Returning = { low: [], high: [] }

/**
 * The names of the cards of a hand once it is drawn as `target`, from the names it had: cards that left an end (more of them out of it than before) are the ones that were at that end; cards that came back (the hand grew) come back to the ends that have fewer
 * cards out than before, named after the cards they are when `back` says (else a new name each); and a hand that cannot be told from the one before (a table opened in the middle of a game, a rig of the debug panel) is named anew. The same `FanKeys` comes back
 * when nothing changed.
 */
export function fanKeysFor(held: FanKeys, target: FanTarget, back: Returning = NONE): FanKeys {
  if (held.count === target.count && held.low === target.low && held.high === target.high) return held
  let next = held.next
  const fresh = (n: number) => Array.from({ length: Math.max(0, n) }, () => `back-${next++}`)
  // the cards revealed from an end left it: the one at that end goes
  const leftLow = Math.min(held.keys.length, Math.max(0, target.low - held.low))
  const leftHigh = Math.min(held.keys.length - leftLow, Math.max(0, target.high - held.high))
  let keys = held.keys.slice(leftLow, held.keys.length - leftHigh)
  // the cards of a turn that failed came back: as many as the hand grew, to the ends that have fewer cards out than before. The first card revealed from the low end was the lowest, so it comes back first; the first from the high end was the highest, so it
  // comes back last
  let coming = Math.max(0, target.count - keys.length)
  const backLow = Math.min(coming, Math.max(0, held.low - target.low))
  coming -= backLow
  const backHigh = Math.min(coming, Math.max(0, held.high - target.high))
  const named = (names: readonly string[], n: number) => [...names.slice(0, n), ...fresh(n - names.length)]
  keys = [...named(back.low, backLow), ...keys, ...named(back.high, backHigh).reverse()]
  if (keys.length !== target.count) keys = fresh(target.count)
  return { keys, count: target.count, low: target.low, high: target.high, next }
}
