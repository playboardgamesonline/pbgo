import { EngineError, type SentAction, cleanChoice, noteEvent, refusal, seatAtTable } from "@pbgo/engine-kit"
import { type Ctx, canGoOn, canPlay, isJump, neededOf, placedOf, topOf } from "./machine"
import { type Action, PILES, type State, TOTAL, valueOf } from "./types"

function end(ctx: Ctx): void {
  const { s } = ctx
  s.phase = "over"
  noteEvent(ctx, { type: "ended", left: TOTAL - placedOf(s) })
}

/** The player whose turn it is cannot lay the cards it still takes: the game is over at once */
function checkStuck(ctx: Ctx): void {
  const { s } = ctx
  if (s.laid >= neededOf(s) || canGoOn(s)) return
  noteEvent(ctx, { type: "stuck", playerId: s.players[s.turn]!.id })
  end(ctx)
}

export function begin(ctx: Ctx, seat: number): void {
  const { s } = ctx
  Object.assign(s, { phase: "playing", turn: seat, laid: 0 })
  noteEvent(ctx, { type: "began", playerId: s.players[seat]!.id })
  checkStuck(ctx)
}

/** The turn ends: as many cards drawn as laid, then the next player who still has some; the ones with none left are passed over */
function endTurn(ctx: Ctx): void {
  const { s } = ctx
  const player = s.players[s.turn]!
  // What the player would like was for the turns of the others: they have had them
  player.wants = PILES.map(() => false)
  const drawn = s.deck.splice(0, s.laid)
  player.hand.push(...drawn)
  if (drawn.length > 0) {
    noteEvent(ctx, { type: "drew", playerId: player.id, count: drawn.length })
    if (s.deck.length === 0) noteEvent(ctx, { type: "deckEmpty", playerId: player.id })
  }
  s.laid = 0
  const count = s.players.length
  const next = s.players.map((_, i) => (s.turn + 1 + i) % count).find((seat) => s.players[seat]!.hand.length > 0)
  if (next === undefined) return end(ctx)
  s.turn = next
  checkStuck(ctx)
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const seat = seatAtTable(s.players.map(({ id }) => id), action.playerId)
  const player = s.players[seat]!

  if (action.type === "want") {
    const pile = cleanChoice(action.pile, PILES.map((_, i) => i))
    const { on } = action
    if (typeof on !== "boolean") throw new EngineError("INVALID_CHOICE", "Say whether you would like to play there")
    if (player.wants[pile] === on) throw refusal("say that again")
    player.wants[pile] = on
    noteEvent(ctx, { type: "wanted", playerId: player.id, pile, on })
    return
  }

  if (action.type === "start") {
    if (s.phase !== "start") throw refusal("begin")
    return begin(ctx, seat)
  }

  if (s.phase !== "playing") throw refusal("play")
  if (seat !== s.turn) throw new EngineError("NOT_YOUR_TURN", "It is another player's turn")

  if (action.type === "endTurn") {
    if (s.laid < neededOf(s)) throw refusal("end the turn")
    return endTurn(ctx)
  }

  const at = player.hand.indexOf(action.card as number)
  if (at < 0) throw new EngineError("UNKNOWN_CARD", "That card is not in your hand")
  const pile = cleanChoice(action.pile, PILES.map((_, i) => i))
  const card = player.hand[at]!
  const top = topOf(s, pile)
  if (!canPlay(valueOf(card), top, pile)) throw new EngineError("DOES_NOT_FIT", "That card does not go on that pile")
  player.hand.splice(at, 1)
  s.piles[pile]!.push(card)
  s.laid += 1
  noteEvent(ctx, { type: "played", playerId: player.id, card, pile, jump: isJump(valueOf(card), top, pile) })
  // Nothing is left to decide with an empty hand
  if (player.hand.length === 0) return endTurn(ctx)
  checkStuck(ctx)
}

/** A card laid may come back to the hand while its player's turn goes on: once the turn ends, cards may have been drawn */
export const takeBack = (before: State, action: Action, after: State): boolean => action.type === "play" && after.phase === "playing" && after.turn === before.turn && after.laid === before.laid + 1
