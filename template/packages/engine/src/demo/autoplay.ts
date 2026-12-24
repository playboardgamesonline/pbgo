import { EngineError } from "@pbgo/engine-kit"
import { bid, playCard } from "./actions"
import { type Ctx, clocked, seatsOf, waitingFor } from "./machine"

/** The move of an absent player: a bid of the average number of tricks per player, or the first card of the hand. Deterministic: no random draw, so that a replay stays exact. */
function play(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatsOf(s).indexOf(playerId)
  const { hand } = s.players[seat]!
  if (s.phase === "bidding") bid(ctx, seat, Math.floor(hand.length / s.players.length))
  else playCard(ctx, seat, hand[0]!.id)
}

/** Plays the current step of a player the game waits for, who is away. The flow of the kit has checked that it does. */
export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  clocked(ctx, at, () => play(ctx, playerId))
}

/**
 * The clock ran out (a system action, played at the time of the deadline): every player the game was waiting for is played for, in seat order, as the takeover plays for an absent one, and the step that follows starts its clock from that time. The
 * players that the first play makes wait are not played for: it is the turn that ran out, not the next one.
 */
export function timeout(ctx: Ctx, at?: number): void {
  const { s } = ctx
  if (s.timer === null) throw new EngineError("INVALID_ACTION")
  clocked(ctx, at, () => {
    for (const id of waitingFor(s)) if (waitingFor(s).includes(id)) play(ctx, id)
  })
}
