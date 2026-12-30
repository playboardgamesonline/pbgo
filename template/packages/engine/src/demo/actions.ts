import { EngineError, type SentAction, allSubmitted, noteEvent, refusal, seatAtTable, submit } from "@pbgo/engine-kit"
import { type Ctx, clocked, roundsOf, seatsOf } from "./machine"
import type { Action, PlayedCard, PlayerState, State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an `EngineError`: a step works on a copy, so a refusal leaves the state as it was.
 */

/** A simultaneous step: everybody answers in any order, and the step ends inside the action of the last one, so the state never sits between two phases. A bid can be changed until the last player has bid. */
export function bid(ctx: Ctx, seat: number, amount: unknown): void {
  const { s } = ctx
  const player = s.players[seat]!
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 0 || amount > player.hand.length) throw new EngineError("INVALID_BID")
  s.bids = submit(s.bids, player.id, amount)
  if (allSubmitted(s.bids)) s.phase = "playing"
}

function addPoint(player: PlayerState): void {
  player.pointsPerRound[player.pointsPerRound.length - 1]! += 1
}

function trickWinner(trick: readonly PlayedCard[], inverse: boolean): PlayedCard {
  return trick.reduce((best, played) => ((inverse ? played.card.value < best.card.value : played.card.value > best.card.value) ? played : best))
}

/** The player of the turn plays a card; the last card of a trick gives it to its winner, who leads the next one. */
export function playCard(ctx: Ctx, seat: number, cardId: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  const player = s.players[seat]!
  const card = player.hand.find((held) => held.id === cardId)
  if (!card) throw new EngineError("UNKNOWN_CARD")

  player.hand = player.hand.filter((held) => held !== card)
  s.trick.push({ playerId: player.id, card })
  noteEvent(ctx, { type: "cardPlayed", playerId: player.id, card })
  s.activePlayer = (seat + 1) % s.players.length
  if (s.trick.length === s.players.length) endTrick(ctx)
}

function endTrick(ctx: Ctx): void {
  const { s } = ctx
  const { playerId: winnerId } = trickWinner(s.trick, s.options.inverse)
  s.activePlayer = seatsOf(s).indexOf(winnerId)
  addPoint(s.players[s.activePlayer]!)
  s.lastTrick = { cards: s.trick, winnerId }
  s.trick = []
  noteEvent(ctx, { type: "trickWon", playerId: winnerId, cards: s.lastTrick.cards.map((played) => played.card) })
  if (s.players.every((player) => player.hand.length === 0)) endRound(ctx)
}

/** One more point for each exact bid (the points of the round are the tricks the player won), then the end, or the break before the next round (`rounds` of the flow). */
function endRound(ctx: Ctx): void {
  const { s } = ctx
  if (s.options.bids) s.players.filter((player) => player.pointsPerRound.at(-1) === s.bids[player.id]).forEach(addPoint)
  s.phase = s.round >= roundsOf(s) ? "over" : "between"
}

/** The rules of an action. The flow of the kit (`flow.ts`) has checked that the game is not over and that the action is well formed: its fields are checked by the rule that reads them. */
export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const bids = action.type === "bid"
  if (s.phase !== (bids ? "bidding" : "playing")) throw refusal(bids ? "bid" : "play a card")
  const seat = seatAtTable(seatsOf(s), action.playerId)
  clocked(ctx, action.at, () => (bids ? bid(ctx, seat, action.amount) : playCard(ctx, seat, action.cardId)))
}

/** A card played may come back to the hand while the round goes on: everybody saw it, nobody showed a thing. Not a bid: the last one reveals the others */
export const takeBack = (before: State, action: Action, after: State): boolean => action.type === "playCard" && after.round === before.round && after.phase === "playing"
