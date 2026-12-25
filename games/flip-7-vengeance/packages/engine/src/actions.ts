import { type SentAction, EngineError, cleanChoice, cleanChoices, noteEvent, playerAt, seatOf } from "@pbgo/engine-kit"
import { discardCard, playOn, swapCards, takeCard } from "./effects"
import { type Ctx, choiceOf, refuse, roundScore, seatOfCard, stayRefusal, stealable, takeableNow } from "./machine"
import { receive, run, startRound } from "./round"
import type { Action, FrameOf, State } from "./types"

/**
 * What a player does, one function per action, taken from Flip 7's `actions.ts`. Every one of them checks what it is given before it changes
 * anything and throws an `EngineError` (the codes are `VENGEANCE_ERROR_CODES`): `step` works on a copy, so a refusal leaves the state as it was.
 */

/** The turn of `by`, which has not acted yet. */
function turnOf(s: State, by: string): FrameOf<"turn"> {
  const frame = s.stack.at(-1)
  if (frame?.kind !== "turn" || frame.acted || playerAt(s.seats, frame.seat) !== by) throw refuse("hit or stay")
  return frame
}

/** `by` hits: a card is turned over in front of them, which ends their turn once what it set off is settled (p. 3). */
export function hit(ctx: Ctx, by: string): void {
  const frame = turnOf(ctx.s, by)
  frame.acted = true
  receive(ctx, frame.seat, { how: "hit" })
  run(ctx)
}

/** `by` stays: they take no more cards this round (p. 3). They need at least one card in front of them (open point 4) and no Zero in their line (p. 8). */
export function stay(ctx: Ctx, by: string): void {
  const { s } = ctx
  const frame = turnOf(s, by)
  const refusal = stayRefusal(s, frame.seat)
  if (refusal === "CANNOT_STAY") throw new EngineError("CANNOT_STAY", "You have no card in front of you: hit")
  if (refusal === "MUST_HIT") throw new EngineError("MUST_HIT", "The Zero is in your line: hit")
  s.status[frame.seat] = "stayed"
  frame.acted = true
  noteEvent(ctx, { kind: "stay", by, points: roundScore(s, frame.seat) })
  run(ctx)
}

/** The `resolve` frame of `by`, whose card asks for that kind of choice. */
function decisionOf(s: State, by: string, kind: "target" | "swap" | "discard"): FrameOf<"resolve"> {
  const frame = s.stack.at(-1)
  if (frame?.kind !== "resolve" || playerAt(s.seats, frame.seat) !== by || choiceOf(s, frame).kind !== kind) throw refuse(kind === "target" ? "choose a target" : kind)
  return frame
}

/** `by` plays the Modifier card, the Just One More, the Flip Four or the Steal they hold on `target` (pp. 9, 11). */
export function chooseTarget(ctx: Ctx, by: string, target: unknown): void {
  const { s } = ctx
  const frame = decisionOf(s, by, "target")
  const seat = typeof target === "string" ? seatOf(s.seats, target) : -1
  const choice = choiceOf(s, frame)
  if (seat < 0 || choice.kind !== "target" || !choice.seats.includes(seat)) throw new EngineError("INVALID_TARGET", "That player cannot get this card")
  playOn(ctx, frame, seat)
  run(ctx)
}

/**
 * `by` takes `card` with a Steal: a card of the line of another player who has not busted (p. 10, open point 12). The Steal was played on them, or
 * they hold it and use it themselves, which plays it on them and takes the card in one move.
 */
export function steal(ctx: Ctx, by: string, card: unknown): void {
  const { s } = ctx
  const held = s.stack.at(-1)
  if (held?.kind === "resolve" && playerAt(s.seats, held.seat) === by && takeableNow(s, held).length > 0) {
    cleanChoice(card, takeableNow(s, held))
    playOn(ctx, held, held.seat)
  }
  const frame = s.stack.at(-1)
  if (frame?.kind !== "steal" || playerAt(s.seats, frame.seat) !== by) throw refuse("steal")
  takeCard(ctx, frame, cleanChoice(card, stealable(s, frame.seat)))
  run(ctx)
}

/** `by`, who holds a Swap, exchanges the two `cards`, of two different lines of players who have not busted (p. 10). */
export function swap(ctx: Ctx, by: string, cards: unknown): void {
  const { s } = ctx
  const frame = decisionOf(s, by, "swap")
  const choice = choiceOf(s, frame)
  const [a, b] = cleanChoices(cards, choice.kind === "swap" ? choice.cards : [], { min: 2, max: 2 })
  if (seatOfCard(s, a!) === seatOfCard(s, b!)) throw new EngineError("INVALID_CHOICE", "A Swap exchanges the cards of two different lines")
  swapCards(ctx, frame, a!, b!)
  run(ctx)
}

/** `by`, who holds a Discard, sends `card` to the discard pile: a card of the line of a player who has not busted, their own included (p. 10). */
export function discard(ctx: Ctx, by: string, card: unknown): void {
  const { s } = ctx
  const frame = decisionOf(s, by, "discard")
  const choice = choiceOf(s, frame)
  discardCard(ctx, frame, cleanChoice(card, choice.kind === "discard" ? choice.cards : []))
  run(ctx)
}

/** The Dealer deals the next round: for a round that ended with no clock. */
export function dealRound(ctx: Ctx, by: string): void {
  const { s } = ctx
  if (s.stack.length > 0 || s.break || playerAt(s.seats, s.dealer) !== by) throw refuse("deal")
  startRound(ctx)
}

/** The rules of an action. The flow of the kit (`flow.ts`) has checked that the game is not over, that the action is well formed, and that the game waits for its player. */
export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const { playerId: by, type } = action
  const top = s.stack.at(-1)
  switch (type) {
    case "hit":
      if (top?.kind !== "turn") throw refuse("hit")
      hit(ctx, by)
      return
    case "stay":
      if (top?.kind !== "turn") throw refuse("stay")
      stay(ctx, by)
      return
    case "target":
      chooseTarget(ctx, by, action.target)
      return
    case "steal":
      steal(ctx, by, action.card)
      return
    case "swap":
      swap(ctx, by, action.cards)
      return
    case "discard":
      discard(ctx, by, action.card)
      return
    case "deal":
      if (top !== undefined) throw refuse("deal")
      dealRound(ctx, by)
      return
  }
}

/** To stay, or to use a card held, may be taken back while the round goes on and as long as it turned no card over. */
export function takeBack(before: State, action: Action, after: State): boolean {
  if (action.type === "hit" || action.type === "deal" || action.type === "nextRound") return false
  return after.stack.length > 0 && after.rng === before.rng && after.deck.length === before.deck.length
}
