import { noteEvent, playerAt, reissueIds, reshuffleDiscard } from "@pbgo/engine-kit"
import { type Ctx, faceOf, isOver, lineOf, lineTypes, nextActive, roundScore, targetsOf, typeOf, winnersOf } from "./machine"
import { isBust, isFlip7 } from "./scoring"
import type { FrameOf, Status } from "./types"

/**
 * How a round goes, taken from Flip 7's `round.ts`. `run` is the engine: it plays the frames of the stack (see `Frame`) until it needs a player,
 * so a move of a player is "change something, then `run`".
 */

/** A round is a few dozen steps; this only stops a bug from looping for ever. */
const GUARD = 10_000

/** Where a card comes from. */
export type Source = { how: "deal" } | { how: "hit" }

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
 * `id` has just come to the line of `seat`: two Number cards of one number bust it (pp. 1, 3; the Lucky 13 aside, p. 9), and seven Number cards
 * make a Flip 7, which ends the round at once (pp. 1, 4).
 */
function settleLine(ctx: Ctx, seat: number, id: number): void {
  const { s } = ctx
  const by = playerAt(s.seats, seat)
  const types = lineTypes(s, seat)
  if (isBust(types)) {
    s.status[seat] = "busted"
    s.stats[seat]!.busts += 1
    noteEvent(ctx, { kind: "bust", by, card: faceOf(s, id) })
    return
  }
  if (isFlip7(types)) {
    s.stats[seat]!.flip7 += 1
    noteEvent(ctx, { kind: "flip7", by })
    endRound(ctx)
  }
}

/**
 * Turns the top card of the draw pile over for `seat`. A Number card goes into the line; an Action or Modifier card is resolved at once by the
 * player who got it (pp. 5, 9, 11). If nothing can be drawn, not even from a reshuffled discard pile, the round ends as if everybody still in
 * had stayed (it cannot happen at a table of 8 players or fewer, but the game must not get stuck).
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
    settleLine(ctx, seat, id)
    return
  }
  s.stack.push({ kind: "resolve", seat, card: id })
}

/** The holder of a Modifier card plays it on `targetSeat`: it goes into that player's line (p. 5) and counts at the end of the round (p. 12). */
export function giveCard(ctx: Ctx, frame: FrameOf<"resolve">, targetSeat: number): void {
  const { s } = ctx
  if (s.stack.at(-1) !== frame) throw new RangeError("Only the last frame can be settled")
  s.stack.pop()
  noteEvent(ctx, { kind: "play", by: playerAt(s.seats, frame.seat), target: playerAt(s.seats, targetSeat), card: faceOf(s, frame.card) })
  lineOf(s, targetSeat).push(frame.card)
}

/** A card with nothing it can do goes to the discard pile, with no effect (p. 11, open point 10). */
function discardUnused(ctx: Ctx, frame: FrameOf<"resolve">): void {
  const { s } = ctx
  if (s.stack.at(-1) !== frame) throw new RangeError("Only the last frame can be settled")
  s.stack.pop()
  s.discard.unshift(frame.card)
  noteEvent(ctx, { kind: "discarded", by: playerAt(s.seats, frame.seat), cards: [faceOf(s, frame.card)] })
}

/**
 * The round is over: everybody still in scores what they hold (the other players of a Flip 7 as if they had stayed, open point 16), the cards
 * still in play go to the discard pile (Flip 7 lays them in the lines, where a Modifier card would count), the points are written down and the
 * deck is handed to the player on the left.
 */
export function endRound(ctx: Ctx): void {
  const { s } = ctx
  for (const frame of s.stack) if (frame.kind === "resolve") s.discard.unshift(frame.card)
  s.stack = []
  s.status = s.status.map((status): Status => (status === "active" ? "stayed" : status))
  const scores = s.seats.map((_, seat) => roundScore(s, seat))
  s.rounds.push(scores)
  s.dealer = (s.dealer + 1) % s.seats.length
  noteEvent(ctx, { kind: "end", scores })
  if (isOver(s)) noteEvent(ctx, { kind: "over", winners: winnersOf(s) })
}

/**
 * A round starts: the cards of the last one go to the discard pile, never back into the draw pile (p. 6), everybody is back in, and the Dealer
 * deals. The first turn is the player on the left of the Dealer.
 */
export function startRound(ctx: Ctx): void {
  const { s } = ctx
  s.discard = [...s.lines.flat(), ...s.discard]
  s.lines = s.seats.map(() => [])
  s.status = s.seats.map((): Status => "active")
  s.stack = [{ kind: "deal", given: 0 }]
  noteEvent(ctx, { kind: "round", number: s.rounds.length + 1, dealer: playerAt(s.seats, s.dealer) })
  run(ctx)
}

/**
 * Plays the round until it needs a player: their hit or stay (`turn`), or where a card they hold goes (`resolve`), unless there is one possible
 * answer, or none: then the engine settles it (open point 22 of the plan).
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
        // The Action cards act from the next slice: until then one is discarded with no effect
        if (typeOf(s, frame.card).kind === "action") {
          discardUnused(ctx, frame)
          break
        }
        const targets = targetsOf(s, frame)
        if (targets.length === 0) discardUnused(ctx, frame)
        else if (targets.length === 1) giveCard(ctx, frame, targets[0]!)
        else return
        break
      }
    }
  }
  throw new RangeError("The round does not settle")
}
