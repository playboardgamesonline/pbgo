import { deal, issueIds, noteEvent, openSubmissions, playerAt, removeFrom, revealSubmissions, shuffle } from "@pbgo/engine-kit"
import { CATALOGUE } from "./catalogue"
import { type Ctx, capturedBonusOf, cardsOf, faceOf, firstLeaderOf, handCount, hasGhost, isOver, nextToPlayOf, rowPoints, tiedOf, tricksOf, typeOf, winnerOf, winnersOf } from "./machine"
import { scoredBonus } from "./scoring"
import type { Play, Row } from "./types"

/**
 * How a round goes. A move of a player changes something, then `run` plays on until the game needs a player: the trick taken when everybody has played, the round scored after its last trick.
 */

/** A round is a few dozen steps; this only stops a bug from looping for ever. */
const GUARD = 1_000

/**
 * Deals round `round`, `dealer` dealing (pp. 4–5): the 70 cards are gathered and go back into hiding, so they hold new ids; they are shuffled, the round's cards are dealt to each hand (at two players a third
 * hand, Graybeard's ghost's pile, p. 15), the rest stay face down, unused, and the bids open.
 */
export function dealRound(ctx: Ctx, round: number, dealer: number): void {
  const { s } = ctx
  s.round = round
  s.dealer = dealer
  delete s.break
  s.ids = issueIds(CATALOGUE.length, ctx.idsRng)
  const cards = cardsOf(s)
  const dealt = deal(shuffle(s.ids, ctx.rng), handCount(s), cards)
  s.hands = dealt.hands.slice(0, s.seats.length)
  s.ghost = hasGhost(s) ? dealt.hands[s.seats.length]! : []
  s.deck = dealt.pile
  s.bids = openSubmissions(s.seats)
  s.trick = []
  s.taken = []
  noteEvent(ctx, { kind: "round", number: round, dealer: playerAt(s.seats, dealer), leader: playerAt(s.seats, firstLeaderOf(s)), cards })
}

/** The last bid is in: every bid is shown, all at once (p. 6). */
export function showBids(ctx: Ctx): void {
  const { s } = ctx
  noteEvent(ctx, { kind: "bids", bids: revealSubmissions(s.bids, s.seats) })
}

/** `play` joins the trick going on: the card leaves its player's hand, or the top of Graybeard's ghost's pile, face up for everybody (pp. 7, 15). */
export function place(ctx: Ctx, play: Play): void {
  const { s } = ctx
  if (play.seat === null) {
    if (s.ghost[0] !== play.card) throw new RangeError("Graybeard's ghost plays the top card of his pile")
    s.ghost.shift()
  } else removeFrom(s.hands[play.seat]!, play.card)
  s.trick.push(play)
  noteEvent(ctx, { kind: "play", by: play.seat === null ? null : playerAt(s.seats, play.seat), card: faceOf(s, play.card), ...(play.as === undefined ? {} : { as: play.as }) })
}

/** Graybeard's ghost's turn: the top card of his pile is turned over into the trick, whatever the lead suit, his Tigress as an Escape (p. 15). */
function ghostPlays(ctx: Ctx): void {
  const { s } = ctx
  const card = s.ghost[0]
  if (card === undefined) throw new RangeError("Graybeard's ghost has a card for every trick of the round")
  const type = typeOf(s, card)
  place(ctx, type.kind === "special" && type.role === "tigress" ? { seat: null, card, as: "escape" } : { seat: null, card })
}

/** The trick going on is complete: the best card wins it, its player takes it and keeps it apart, and leads the next one (p. 7). */
function takeTrick(ctx: Ctx): void {
  const { s } = ctx
  const winner = winnerOf(s, s.trick)
  s.taken.push(s.trick)
  s.trick = []
  noteEvent(ctx, { kind: "trick", winner: winner.seat === null ? null : playerAt(s.seats, winner.seat), card: faceOf(s, winner.card) })
}

/**
 * The last trick is taken: the round is scored (pp. 11–13), a row of the score sheet: the bids, the tricks taken, and the bonus of the cards captured for a bid made exactly. Its tricks stay on the table
 * until the next deal, so that the round can be read. After the tenth round the game is over (p. 11).
 */
function scoreRound(ctx: Ctx): void {
  const { s } = ctx
  const bids = revealSubmissions(s.bids, s.seats)
  const tricks = tricksOf(s)
  const captured = capturedBonusOf(s)
  const row: Row = { bids, tricks, bonus: bids.map((bid, seat) => scoredBonus(bid, tricks[seat]!, captured[seat]!)) }
  s.sheet.push(row)
  noteEvent(ctx, { kind: "scored", round: s.round, cards: cardsOf(s), bids, tricks, bonus: row.bonus, points: rowPoints(s, row, s.sheet.length - 1) })
  if (isOver(s)) noteEvent(ctx, { kind: "over", winners: winnersOf(s) })
  const tied = tiedOf(s)
  if (tied.length > 0) noteEvent(ctx, { kind: "tie", players: tied })
}

/** Plays on until the game needs a player: Graybeard's ghost's cards when his turn comes, a complete trick taken, and the last trick of the round scores it. */
export function run(ctx: Ctx): void {
  const { s } = ctx
  for (let guard = 0; guard < GUARD; guard++) {
    if (s.trick.length < handCount(s)) {
      const next = nextToPlayOf(s)
      if (next === undefined) throw new RangeError("A trick that is not complete has a player to play")
      if (next !== null) return
      ghostPlays(ctx)
      continue
    }
    takeTrick(ctx)
    if (s.hands.every((hand) => hand.length === 0) && s.ghost.length === 0) {
      scoreRound(ctx)
      return
    }
  }
  throw new RangeError("The round does not settle")
}
