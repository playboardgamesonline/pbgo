import { EngineError, type SentAction, noteEvent, refusal, seatAtTable } from "@pbgo/engine-kit"
import { type Ctx, clocked, isOver, seatsOf, sortHand, totalOf } from "./machine"
import { extended, jokerFor, meldOf, meldValue, penaltyOf, swapped } from "./melds"
import { restock } from "./round"
import { type Action, type Card, type Meld, OPENING } from "./types"

/** What a player who never opened pays at the end of the round, whatever their hand */
export const NOT_OPENED = 100

function active(ctx: Ctx, seat: number, step: "draw" | "play"): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  if (s.turnStep !== step) {
    if (step === "draw") throw new EngineError("ALREADY_DREW")
    throw new EngineError("DRAW_FIRST")
  }
}

/** The active player takes the top card of the stock or of the discard pile */
export function draw(ctx: Ctx, seat: number, from: unknown): void {
  const { s } = ctx
  active(ctx, seat, "draw")
  if (from !== "stock" && from !== "discard") throw new EngineError("INVALID_PILE")
  const player = s.players[seat]!
  let card: Card
  if (from === "discard") {
    if (s.discard.length === 0) throw new EngineError("INVALID_PILE")
    card = s.discard.pop()!
    s.taken = card.id
  } else {
    if (s.stock.length === 0) throw new EngineError("INVALID_PILE")
    card = s.stock.shift()!
    s.taken = null
  }
  player.hand = sortHand([...player.hand, card])
  s.turnStep = "play"
  // the card drawn from the stock is the player's secret; the one taken from the discard pile was seen by all
  noteEvent(ctx, { type: "drew", playerId: player.id, from, card: from === "discard" ? card : null })
}

function cardsOf(hand: readonly Card[], ids: unknown): Card[] | null {
  if (!Array.isArray(ids)) return null
  const cards = ids.map((id) => hand.find((card) => card.id === id))
  if (cards.some((card) => !card) || new Set(ids).size !== ids.length) return null
  return cards as Card[]
}

/** The active player lays one meld or more from their hand. Their first melds of a round are laid together and are worth 51 points or more */
export function meld(ctx: Ctx, seat: number, groups: unknown): void {
  const { s } = ctx
  active(ctx, seat, "play")
  const player = s.players[seat]!
  if (!Array.isArray(groups) || groups.length === 0) throw new EngineError("INVALID_MELD")
  const used = new Set<string>()
  const melds: Meld[] = []
  for (const ids of groups) {
    const cards = cardsOf(player.hand, ids)
    if (!cards || cards.some((card) => used.has(card.id))) throw new EngineError("INVALID_MELD")
    cards.forEach((card) => used.add(card.id))
    const made = meldOf(cards, player.id)
    if (!made) throw new EngineError("INVALID_MELD")
    melds.push(made)
  }
  const value = melds.reduce((sum, made) => sum + meldValue(made), 0)
  const opening = !player.opened
  if (opening && value < OPENING) throw new EngineError("OPENING_TOO_LOW")
  player.hand = player.hand.filter((card) => !used.has(card.id))
  player.opened = true
  const first = s.melds.length
  s.melds.push(...melds)
  noteEvent(ctx, { type: "melded", playerId: player.id, melds: melds.map((_, i) => first + i), opening: opening ? value : null })
  if (player.hand.length === 0) endRound(ctx, seat)
}

/** The active player, once they opened, adds a card of their hand to any meld of the table, or puts it in place of a joker that stands for it and takes the joker */
export function layOff(ctx: Ctx, seat: number, cardId: unknown, index: unknown, joker: unknown): void {
  const { s } = ctx
  active(ctx, seat, "play")
  const player = s.players[seat]!
  if (!player.opened) throw new EngineError("OPEN_FIRST")
  const card = player.hand.find((held) => held.id === cardId)
  if (!card) throw new EngineError("UNKNOWN_CARD")
  const target = typeof index === "number" ? s.melds[index] : undefined
  if (!target) throw new EngineError("INVALID_MELD")
  let freed: Card | null = null
  if (joker === true) {
    const at = jokerFor(target, card)
    if (at < 0) throw new EngineError("NO_JOKER_TO_TAKE")
    freed = target.cards[at]!.card
    s.melds[index as number] = swapped(target, at, card)
  } else {
    const next = extended(target, card)
    if (!next) throw new EngineError("DOES_NOT_FIT")
    s.melds[index as number] = next
  }
  player.hand = sortHand([...player.hand.filter((held) => held !== card), ...(freed ? [freed] : [])])
  noteEvent(ctx, { type: "laidOff", playerId: player.id, meld: index as number, card, joker: freed })
  if (player.hand.length === 0) endRound(ctx, seat)
}

/** The active player puts a card on the discard pile, which ends their turn; their last card ends the round */
export function discard(ctx: Ctx, seat: number, cardId: unknown): void {
  const { s } = ctx
  active(ctx, seat, "play")
  const player = s.players[seat]!
  const card = player.hand.find((held) => held.id === cardId)
  if (!card) throw new EngineError("UNKNOWN_CARD")
  if (card.id === s.taken && player.hand.length > 1) throw new EngineError("TAKEN_FROM_DISCARD")
  player.hand = player.hand.filter((held) => held !== card)
  s.discard.push(card)
  noteEvent(ctx, { type: "discarded", playerId: player.id, card })
  if (player.hand.length === 0) return endRound(ctx, seat)
  s.taken = null
  s.turnStep = "draw"
  s.activePlayer = (seat + 1) % s.players.length
  // the stock ran out: the discard pile becomes the stock once; the second time, the round ends with nobody out
  if (s.stock.length === 0) {
    if (s.restocks === 0) restock(ctx)
    if (s.stock.length === 0) {
      noteEvent(ctx, { type: "stockOut" })
      endRound(ctx, -1)
    }
  }
}

/** A player went out (`winner`, -1 when the stock ran out): each other player pays the cards left in their hand, or 100 when they never opened; the game ends once a total reaches the target */
function endRound(ctx: Ctx, winner: number): void {
  const { s } = ctx
  if (winner >= 0) noteEvent(ctx, { type: "wentOut", playerId: s.players[winner]!.id })
  const penalties = s.players.map((player, seat) => (seat === winner ? 0 : player.opened ? player.hand.reduce((sum, card) => sum + penaltyOf(card), 0) : NOT_OPENED))
  s.players.forEach((player, seat) => player.penalties.push(penalties[seat]!))
  noteEvent(ctx, { type: "roundScored", penalties })
  if (s.players.some((player) => totalOf(player.penalties) >= s.options.target)) {
    s.phase = "over"
    s.taken = null
    return
  }
  // the break before the next round (`rounds` of the flow): its clock deals it
  s.phase = "between"
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  if (s.phase !== "playing") throw refusal("play")
  const seat = seatAtTable(seatsOf(s), action.playerId)
  clocked(ctx, action.at, () => {
    switch (action.type) {
      case "draw":
        return draw(ctx, seat, action.from)
      case "meld":
        return meld(ctx, seat, action.groups)
      case "layOff":
        return layOff(ctx, seat, action.cardId, action.meld, action.joker)
      case "discard":
        return discard(ctx, seat, action.cardId)
    }
  })
  if (isOver(s)) s.timer = null
}
