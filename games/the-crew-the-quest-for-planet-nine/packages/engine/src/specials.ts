import { noteEvent, removeFrom } from "@pbgo/engine-kit"
import type { CardKey } from "./catalogue"
import { type Ctx, faceOf, hasJarvis, heldBy, idOf, isJarvis, leftOf, membersOf, rightOf } from "./machine"

/**
 * The special rules of the missions that act on the table: mission 46's announcement of the pink 9 and mission 12's draws after the first trick. The special rules that judge the tricks are `judge.ts`'s.
 */

/** The card whose holder is announced in mission 46. */
export const PINK_NINE: CardKey = "pink-9"

/**
 * Mission 46 (open point "the pink nine"): once the hands are final, after the distress signal's pass, the holder of the pink 9 says so, JARVIS included, without saying which of its cards; the member on
 * their left has to win every trick that holds a pink card. Found again at each attempt.
 */
export function announcePinkNine(ctx: Ctx): void {
  const { s } = ctx
  const card = idOf(s, PINK_NINE)
  const holder = membersOf(s).find((member) => heldBy(s, member).includes(card))
  if (holder === undefined) throw new RangeError("Every card of the box is dealt")
  const member = leftOf(s, holder)
  s.named = [member]
  noteEvent(ctx, { kind: "pinkNine", holder, member })
}

/**
 * Mission 12 (open point "the random card"): right after the first trick, every member draws a card at random from the hand of the member on their right, all at once, from the hands as they were; a
 * rocket may be drawn, a communicated card lies on the table and never is (reading 5). At two players the two players draw from each other, JARVIS taking part in neither (open point "a crew member in the
 * special rules"). Each draw is told to its two players only.
 */
export function drawAfterFirstTrick(ctx: Ctx): void {
  const { s } = ctx
  const draws = membersOf(s).flatMap((to) => {
    if (isJarvis(s, to)) return []
    const from = hasJarvis(s) ? 1 - to : rightOf(s, to)
    const laid = s.radio[from]?.card
    const cards = s.hands[from]!.filter((card) => card !== laid)
    return [{ from, to, card: cards[Math.floor(ctx.rng() * cards.length)]! }]
  })
  for (const { from, card } of draws) removeFrom(s.hands[from]!, card)
  for (const { from, to, card } of draws) {
    s.hands[to]!.push(card)
    noteEvent(ctx, { kind: "draw", from, to, card: faceOf(s, card) }, { to: [s.seats[from]!, s.seats[to]!], masked: { kind: "draw", from, to } })
  }
}
