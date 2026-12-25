import { noteEvent, playerAt, reissueIds, reshuffleDiscard } from "@pbgo/engine-kit"
import { discardCard, playOn, swapCards, takeCard } from "./effects"
import { arrive, discardUnused, endRound } from "./line"
import { type Ctx, answersOf, choiceOf, faceOf, facesOf, lineOf, nextActive, roundScore, stealable, typeOf } from "./machine"
import type { FrameOf, Status } from "./types"

/**
 * How a round goes, taken from Flip 7's `round.ts`. `run` is the engine: it plays the frames of the stack (see `Frame`) until it needs a player,
 * so a move of a player is "change something, then `run`".
 */

/** A round is a few dozen steps; this only stops a bug from looping for ever. */
const GUARD = 10_000

/** Where a card comes from: a Flip Four sets aside the Action and Modifier cards it flips (they wait for its four cards to be done). */
export type Source = { how: "deal" } | { how: "hit" } | { how: "more" } | { how: "flip"; frame: FrameOf<"flip"> }

/**
 * The top card of the draw pile. When it is empty the discard pile, every card of it, is shuffled into a new one, as the booklet says (p. 6,
 * open point 18): its cards were seen face up, so they go back into hiding under new ids, and no id a player saw is ever in the draw pile (Flip 7
 * keeps the old ids). `null` when no card is left anywhere.
 */
function drawCard(ctx: Ctx): number | null {
  const { s } = ctx
  if (s.deck.length === 0) {
    if (s.discard.length === 0) return null
    const { ids, fresh } = reissueIds(s.ids, s.discard, ctx.idsRng)
    s.ids = ids
    const piles = reshuffleDiscard({ deck: s.deck, discard: fresh }, ctx.rng)
    s.deck = piles.deck
    s.discard = piles.discard
    noteEvent(ctx, { kind: "reshuffle" })
  }
  return s.deck.shift() ?? null
}

/**
 * Turns the top card of the draw pile over for `seat`. A Number card goes into the line (`arrive`); an Action or Modifier card is resolved at once
 * by the player who got it (pp. 5, 9, 11), or set aside during a Flip Four until its four cards are done (p. 11). If nothing can be drawn, not
 * even from a reshuffled discard pile, the round ends as if everybody still in had stayed (it cannot happen at a table of 8 players or fewer, but
 * the game must not get stuck).
 */
export function receive(ctx: Ctx, seat: number, source: Source): void {
  const { s } = ctx
  const id = drawCard(ctx)
  if (id === null) {
    endRound(ctx)
    return
  }
  noteEvent(ctx, { kind: "draw", by: playerAt(s.seats, seat), card: faceOf(s, id), how: source.how })
  const card = typeOf(s, id)
  if (card.kind === "number" || card.kind === "special") {
    lineOf(s, seat).push(id)
    arrive(ctx, seat, id)
    return
  }
  if (source.how === "flip") {
    source.frame.held.push(id)
    return
  }
  s.stack.push({ kind: "resolve", seat, card: id })
}

/** Settles the choice of a `resolve` frame that has one possible answer: the engine makes it (point 22 of the plan). */
function answerOnly(ctx: Ctx, frame: FrameOf<"resolve">): void {
  const choice = choiceOf(ctx.s, frame)
  switch (choice.kind) {
    case "target":
      playOn(ctx, frame, choice.seats[0]!)
      return
    case "discard":
      discardCard(ctx, frame, choice.cards[0]!)
      return
    case "swap":
      // one pair: two lines that hold one card each
      swapCards(ctx, frame, choice.cards[0]!, choice.cards[1]!)
      return
  }
}

/**
 * A round starts: the cards of the last one go to the discard pile, never back into the draw pile (p. 6), everybody is back in, and the Dealer
 * deals. The first turn is the player on the left of the Dealer.
 */
export function startRound(ctx: Ctx): void {
  const { s } = ctx
  s.discard = [...s.lines.flat().reverse(), ...s.discard]
  s.lines = s.seats.map(() => [])
  s.status = s.seats.map((): Status => "active")
  s.stack = [{ kind: "deal", given: 0 }]
  delete s.break
  noteEvent(ctx, { kind: "round", number: s.rounds.length + 1, dealer: playerAt(s.seats, s.dealer) })
  run(ctx)
}

/**
 * Plays the round until it needs a player: their hit or stay (`turn`), where a card they hold goes (`resolve`), or the card they steal
 * (`steal`), unless there is one possible answer, or none: then the engine settles it (point 22 of the plan, open point 10).
 */
export function run(ctx: Ctx): void {
  const { s } = ctx
  for (let guard = 0; guard < GUARD; guard++) {
    const frame = s.stack.at(-1)
    if (frame === undefined) return
    switch (frame.kind) {
      case "deal": {
        if (frame.given >= s.seats.length) {
          s.stack.pop()
          const first = nextActive(s, s.dealer)
          if (first === null) endRound(ctx)
          else s.stack.push({ kind: "turn", seat: first, acted: false })
          break
        }
        // the player on the left of the Dealer first, the Dealer last; a player who is out of the round by then gets no card (open point 2)
        const seat = (s.dealer + 1 + frame.given) % s.seats.length
        frame.given += 1
        if (s.status[seat] === "active") receive(ctx, seat, { how: "deal" })
        break
      }
      case "turn": {
        if (!frame.acted) return
        s.stack.pop()
        const next = nextActive(s, frame.seat)
        if (next === null) endRound(ctx)
        else s.stack.push({ kind: "turn", seat: next, acted: false })
        break
      }
      case "resolve": {
        const answers = answersOf(choiceOf(s, frame))
        if (answers === 0) discardUnused(ctx, frame)
        else if (answers === 1) answerOnly(ctx, frame)
        else return
        break
      }
      case "steal": {
        const cards = stealable(s, frame.seat)
        if (cards.length === 0) discardUnused(ctx, frame)
        else if (cards.length === 1) takeCard(ctx, frame, cards[0]!)
        else return
        break
      }
      case "more": {
        if (frame.card !== null) {
          // the player takes the next card, and the Just One More goes to the discard pile once it is taken (FAQ); a Flip 7 may end the round meanwhile
          const card = frame.card
          receive(ctx, frame.seat, { how: "more" })
          if (s.stack.includes(frame)) {
            frame.card = null
            s.discard.unshift(card)
          }
          break
        }
        // what the card set off is settled: the player stays, unless they busted; a player who had stayed stays out (p. 10)
        s.stack.pop()
        if (s.status[frame.seat] === "active") {
          s.status[frame.seat] = "stayed"
          noteEvent(ctx, { kind: "stay", by: playerAt(s.seats, frame.seat), points: roundScore(s, frame.seat) })
        }
        break
      }
      case "flip": {
        if (frame.card !== null) {
          if (s.status[frame.seat] === "busted") {
            // the flips stop on a bust, and the cards set aside are discarded unresolved (p. 11)
            s.stack.pop()
            s.discard = [frame.card, ...frame.held, ...s.discard]
            if (frame.held.length > 0) noteEvent(ctx, { kind: "discarded", by: playerAt(s.seats, frame.seat), cards: facesOf(s, frame.held) })
            break
          }
          if (frame.remaining > 0) {
            frame.remaining -= 1
            receive(ctx, frame.seat, { how: "flip", frame })
            break
          }
          // the four cards are flipped: the Flip Four goes to the discard pile, and the cards set aside are resolved one by one, in the order
          // they came, whatever happens to the player meanwhile (p. 11, FAQ, open point 15)
          s.discard.unshift(frame.card)
          frame.card = null
        }
        const next = frame.held.shift()
        if (next === undefined) s.stack.pop()
        else s.stack.push({ kind: "resolve", seat: frame.seat, card: next })
        break
      }
    }
  }
  throw new RangeError("The round does not settle")
}
