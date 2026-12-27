import { EngineError, type SentAction, noteEvent, refusal, seatAtTable } from "@pbgo/engine-kit"
import { BELOTE, CAPOT, type Ctx, clocked, isOver, LAST_TRICK, pointsOf, ROUND_POINTS, seatsOf, teamOf, totalsOf, TRICKS } from "./machine"
import { redeal, startPlay } from "./round"
import { refusalOf, winningPlay } from "./rules"
import { type Action, type Card, SUITS, type Suit } from "./types"

const isSuit = (value: unknown): value is Suit => typeof value === "string" && (SUITS as readonly string[]).includes(value)

/** A player takes or passes. In the first turn, taking makes the turned card's suit trump; in the second, the player names another suit */
export function bid(ctx: Ctx, seat: number, take: unknown, suit: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  if (typeof take !== "boolean") throw new EngineError("INVALID_BID")
  const turned = s.turned!
  const player = s.players[seat]!
  if (take) {
    const trump = s.bidTurn === 1 ? turned.suit : suit
    if (!isSuit(trump) || (s.bidTurn === 2 && trump === turned.suit)) throw new EngineError("INVALID_BID")
    s.said[seat] = trump
    noteEvent(ctx, { type: "bid", playerId: player.id, said: trump, turn: s.bidTurn })
    startPlay(ctx, seat, trump)
    return
  }
  s.said[seat] = "pass"
  noteEvent(ctx, { type: "bid", playerId: player.id, said: "pass", turn: s.bidTurn })
  const n = s.players.length
  const next = (seat + 1) % n
  if (seat === s.dealer) {
    if (s.bidTurn === 2) return redeal(ctx)
    s.bidTurn = 2
  }
  s.activePlayer = next
}

export function playCard(ctx: Ctx, seat: number, cardId: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  const player = s.players[seat]!
  const card = player.hand.find((held) => held.id === cardId)
  if (!card) throw new EngineError("UNKNOWN_CARD")
  // each refusal thrown by its own code, so that the codes the engine throws can be read from its source
  switch (refusalOf(s, seat, card)) {
    case "MUST_FOLLOW_SUIT":
      throw new EngineError("MUST_FOLLOW_SUIT")
    case "MUST_OVERTRUMP":
      throw new EngineError("MUST_OVERTRUMP")
    case "MUST_TRUMP":
      throw new EngineError("MUST_TRUMP")
  }
  player.hand = player.hand.filter((held) => held !== card)
  s.trick.push({ playerId: player.id, card })
  noteEvent(ctx, { type: "cardPlayed", playerId: player.id, card })
  if (s.belote && s.belote.seat === seat && card.suit === s.trump && (card.rank === 12 || card.rank === 13)) {
    s.belote.played += 1
    noteEvent(ctx, { type: "belote", playerId: player.id, word: s.belote.played === 1 ? "belote" : "rebelote" })
  }
  s.activePlayer = (seat + 1) % s.players.length
  if (s.trick.length === s.players.length) endTrick(ctx)
}

const cardPoints = (cards: readonly Card[], trump: Suit | null) => cards.reduce((sum, card) => sum + pointsOf(card, trump), 0)

function endTrick(ctx: Ctx): void {
  const { s } = ctx
  const { playerId: winnerId } = winningPlay(s.trick, s.trump)
  const seat = seatsOf(s).indexOf(winnerId)
  const cards = s.trick.map((played) => played.card)
  const team = s.teams[teamOf(seat)]
  team.taken.push(...cards)
  team.tricks += 1
  s.lastTrick = { cards: s.trick, winnerId }
  s.trick = []
  s.tricksPlayed += 1
  s.activePlayer = seat
  const last = s.tricksPlayed === TRICKS
  noteEvent(ctx, { type: "trickWon", playerId: winnerId, points: cardPoints(cards, s.trump) + (last ? LAST_TRICK : 0) })
  if (last) endRound(ctx, teamOf(seat))
}

/**
 * The points of the round. Each team counts the cards it took, and the last trick is worth 10 more (162 in all); a team that took every trick scores 252. The team of the player who holds the king and the queen of
 * trumps scores 20 more (belote and rebelote). The taker's team must score more than the other one: then each team scores its own points; otherwise the taker's team is "dedans" and the other one scores 162 (252 for a
 * capot) and its own belote. A tie leaves the taker's team its belote only, and the other team its own points.
 */
function endRound(ctx: Ctx, lastTeam: 0 | 1): void {
  const { s } = ctx
  const takerTeam = teamOf(s.taker!)
  const defence = (1 - takerTeam) as 0 | 1
  const capot = s.teams.findIndex((team) => team.tricks === TRICKS)
  const own = [0, 1].map((t) => (capot === t ? CAPOT : capot >= 0 ? 0 : cardPoints(s.teams[t]!.taken, s.trump) + (lastTeam === t ? LAST_TRICK : 0)))
  const bonus = [0, 1].map((t) => (s.belote && teamOf(s.belote.seat) === t ? BELOTE : 0))
  const totals = [0, 1].map((t) => own[t]! + bonus[t]!)
  const made = totals[takerTeam]! > totals[defence]!
  const points: [number, number] = [0, 0]
  if (made) {
    points[takerTeam] = totals[takerTeam]!
    points[defence] = totals[defence]!
  } else if (totals[takerTeam] === totals[defence]) {
    points[takerTeam] = bonus[takerTeam]!
    points[defence] = totals[defence]!
  } else {
    points[takerTeam] = bonus[takerTeam]!
    points[defence] = (capot === defence ? CAPOT : ROUND_POINTS) + bonus[defence]!
  }
  s.teams.forEach((team, t) => team.pointsPerRound.push(points[t]!))
  noteEvent(ctx, { type: "roundScored", points, made, capot: capot >= 0 })
  const [a, b] = totalsOf(s)
  if (Math.max(a, b) >= s.options.target && a !== b) {
    s.phase = "over"
    return
  }
  // the break before the next round (`rounds` of the flow): its clock deals it
  s.phase = "between"
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const bidding = action.type === "bid"
  if (s.phase !== (bidding ? "bidding" : "playing")) throw refusal(bidding ? "bid" : "play a card")
  const seat = seatAtTable(seatsOf(s), action.playerId)
  clocked(ctx, action.at, () => (bidding ? bid(ctx, seat, action.take, action.suit) : playCard(ctx, seat, action.cardId)))
  if (isOver(s)) s.timer = null
}
