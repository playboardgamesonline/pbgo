import { EngineError, type SentAction, noteEvent, playerAt, seatAtTable } from "@pbgo/engine-kit"
import type { CardId } from "./catalogue"
import { type Ctx, cardsOf, isScored } from "./machine"
import { endRound } from "./round"
import { collect, ledOf, playable, shareOf } from "./trick"
import type { Action, State } from "./types"

/** What a player does. Everything is checked before anything changes. */

/** Plays a card; the last one of a trick gives it to its winner, who leads the next */
export function play(ctx: Ctx, seat: number, card: unknown): void {
  const { s } = ctx
  const hand = s.hands[seat]!
  if (!hand.includes(card as CardId)) throw new EngineError("UNKNOWN_CARD", "You do not hold this card")
  const id = card as CardId
  if (!playable(hand, ledOf(cardsOf(s.trick))).includes(id)) throw new EngineError("MUST_FOLLOW", "You hold the lead suit: play it, or a Jester")
  s.hands[seat] = hand.filter((held) => held !== id)
  s.trick.push({ seat, card: id })
  noteEvent(ctx, { type: "play", playerId: playerAt(s.seats, seat), card: id })
  if (s.trick.length === s.seats.length) endTrick(ctx)
}

function endTrick(ctx: Ctx): void {
  const { s } = ctx
  const { winner, kept, discarded } = shareOf(cardsOf(s.trick))
  const { seat } = s.trick[winner]!
  const { pile, cancelled } = collect(s.piles[seat]!, kept)
  s.piles[seat] = pile
  s.cancelled = cancelled
  s.lastTrick = s.trick
  s.trick = []
  s.leader = seat
  noteEvent(ctx, { type: "trick", playerId: playerAt(s.seats, seat), kept, cancelled, discarded })
  if (s.hands.every((hand) => hand.length === 0)) endRound(ctx)
}

/** The rules of an action. The flow has checked that it is the player's turn */
export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  play(ctx, seatAtTable(ctx.s.seats, action.playerId), action.card)
}

/** A card played is public and shows nothing else, the trick it ends included: it may come back until the round is counted */
export const takeBack = (_before: State, _action: Action, after: State): boolean => !isScored(after)
