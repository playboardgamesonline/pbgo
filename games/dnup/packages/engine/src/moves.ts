import { handOf, rivalOf, setAt, setValue, valueOf } from "./machine"
import type { Moves, Place, State } from "./types"

/**
 * What the player of a turn may do, read from the hand and the table as they are: what the view offers the board, what `apply` accepts and what an absent
 * player is played with. Nothing here changes the state.
 */

/**
 * Whether a set of `size` cards and `value` may lie on the table now, at `place` (pp. 1–2): it may when no other set has that size, and when one has, only
 * with a strictly higher value (the FAQ: an equal value is not enough). Gives the set it would send off the table (`beats`), or `false` when it may not lie.
 */
export function standing(s: State, size: number, value: number, place: Place): { beats: Place | null } | false {
  const rival = rivalOf(s, size, place)
  if (rival === null) return { beats: null }
  return value > setValue(s, setAt(s, rival)) ? { beats: rival } : false
}

/** The cards of a hand by active value: each value it holds, in increasing order, with its cards in the order of the hand. */
export function byValue(s: State, hand: readonly number[]): { value: number; cards: number[] }[] {
  const groups = new Map<number, number[]>()
  for (const id of hand) {
    const value = valueOf(s, id)
    groups.set(value, [...(groups.get(value) ?? []), id])
  }
  return [...groups.keys()].sort((a, b) => a - b).map((value) => ({ value, cards: groups.get(value)! }))
}

/**
 * A, play a set (p. 1): for each active value of the hand, the sizes of a set of that value that may be played now, in the area of the turn. Not every card of
 * the value needs to be played, so every size from one to the number held is looked at.
 */
export function playsOf(s: State, seat: number): Moves["play"] {
  const place = { seat, area: s.turn.area }
  return byValue(s, handOf(s, seat)).flatMap(({ value, cards }) => {
    const sizes = cards.flatMap((_, i) => (standing(s, i + 1, value, place) ? [i + 1] : []))
    return sizes.length > 0 ? [{ value, sizes }] : []
  })
}

/** What the player in `seat`, whose turn it is, may do now. Rotating the hand (D) is always possible. */
export function movesOf(s: State, seat: number): Moves {
  return { play: playsOf(s, seat) }
}
