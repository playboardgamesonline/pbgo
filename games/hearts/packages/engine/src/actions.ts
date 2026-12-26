import { EngineError, type SentAction, allSubmitted, noteEvent, passAround, refusal, seatAtTable, submit, trickWinner } from "@pbgo/engine-kit"
import { type Ctx, clocked, directionOf, isOver, MOON_POINTS, PASS_SIZE, pointsOf, seatsOf, sortHand, stepsOf, totalsOf } from "./machine"
import { startPlay } from "./round"
import { refusalOf } from "./rules"
import type { Action, Card } from "./types"

/** A player picks the three cards they give. They may change them until the last player has chosen; then every hand goes on at once */
export function passCards(ctx: Ctx, seat: number, cardIds: unknown): void {
  const { s } = ctx
  const player = s.players[seat]!
  if (!Array.isArray(cardIds) || cardIds.length !== PASS_SIZE || new Set(cardIds).size !== PASS_SIZE) throw new EngineError("INVALID_PASS")
  if (!cardIds.every((id) => player.hand.some((card) => card.id === id))) throw new EngineError("UNKNOWN_CARD")
  s.passes = submit(s.passes, player.id, cardIds as string[])
  if (!allSubmitted(s.passes)) return
  const direction = directionOf(s.round, s.players.length)
  const given = s.players.map((held) => held.hand.filter((card) => s.passes[held.id]!.includes(card.id)))
  const received = passAround(given, stepsOf(direction, s.players.length))
  s.players.forEach((held, i) => {
    held.hand = sortHand([...held.hand.filter((card) => !s.passes[held.id]!.includes(card.id)), ...received[i]!])
  })
  noteEvent(ctx, { type: "cardsPassed", direction })
  startPlay(ctx)
}

export function playCard(ctx: Ctx, seat: number, cardId: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  const player = s.players[seat]!
  const card = player.hand.find((held) => held.id === cardId)
  if (!card) throw new EngineError("UNKNOWN_CARD")
  // each refusal thrown by its own code, so that the codes the engine throws can be read from its source
  switch (refusalOf(s, player.hand, card)) {
    case "MUST_LEAD_TWO_OF_CLUBS":
      throw new EngineError("MUST_LEAD_TWO_OF_CLUBS")
    case "MUST_FOLLOW_SUIT":
      throw new EngineError("MUST_FOLLOW_SUIT")
    case "NO_POINTS_FIRST_TRICK":
      throw new EngineError("NO_POINTS_FIRST_TRICK")
    case "HEARTS_NOT_BROKEN":
      throw new EngineError("HEARTS_NOT_BROKEN")
  }

  player.hand = player.hand.filter((held) => held !== card)
  s.trick.push({ playerId: player.id, card })
  noteEvent(ctx, { type: "cardPlayed", playerId: player.id, card })
  if (card.suit === "hearts" && !s.heartsBroken) {
    s.heartsBroken = true
    noteEvent(ctx, { type: "heartsBroken", playerId: player.id })
  }
  s.activePlayer = (seat + 1) % s.players.length
  if (s.trick.length === s.players.length) endTrick(ctx)
}

const trickPoints = (cards: readonly Card[]) => cards.reduce((sum, card) => sum + pointsOf(card), 0)

function endTrick(ctx: Ctx): void {
  const { s } = ctx
  const { playerId: winnerId } = trickWinner(s.trick, { suitOf: (card) => card.suit, rankOf: (card) => card.rank })
  const seat = seatsOf(s).indexOf(winnerId)
  const cards = s.trick.map((played) => played.card)
  s.players[seat]!.taken.push(...cards)
  s.lastTrick = { cards: s.trick, winnerId }
  s.trick = []
  s.tricksPlayed += 1
  s.activePlayer = seat
  noteEvent(ctx, { type: "trickWon", playerId: winnerId, cards, points: trickPoints(cards) })
  if (s.players.every((player) => player.hand.length === 0)) endRound(ctx)
}

/** The points of the round, the moon shot if the option is on, then the next round or the end: the game ends once a total reaches the target, and the fewest points win */
function endRound(ctx: Ctx): void {
  const { s } = ctx
  let points = s.players.map((player) => trickPoints(player.taken))
  const shooter = points.indexOf(MOON_POINTS)
  if (s.options.moon && shooter >= 0) {
    points = points.map((_, i) => (i === shooter ? 0 : MOON_POINTS))
    noteEvent(ctx, { type: "moonShot", playerId: s.players[shooter]!.id })
  }
  s.players.forEach((player, i) => player.pointsPerRound.push(points[i]!))
  noteEvent(ctx, { type: "roundScored", points })
  // the end, or the break before the next round (`rounds` of the flow)
  s.phase = Math.max(...totalsOf(s)) >= s.options.target ? "over" : "between"
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const passing = action.type === "passCards"
  if (s.phase !== (passing ? "passing" : "playing")) throw refusal(passing ? "pass cards" : "play a card")
  const seat = seatAtTable(seatsOf(s), action.playerId)
  clocked(ctx, action.at, () => (passing ? passCards(ctx, seat, action.cardIds) : playCard(ctx, seat, action.cardId)))
  if (isOver(s)) s.timer = null
}
