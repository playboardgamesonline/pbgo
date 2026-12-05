import { EngineError, seatOf } from "@pbgo/engine-kit"
import { bid, dealNext, playCard, rest } from "./actions"
import { TRUMP, type CardType, type Suit } from "./catalogue"
import { type Ctx, close, ledOf, open, playableOf, stageOf, tricksOf, typeOf, waitingFor } from "./machine"
import type { Declaration } from "./scoring"
import type { SkullKingStep, State } from "./types"

/**
 * Playing for a player who is away: one move, legal and always the same for the same state, never a click. A fallback that keeps the table moving, not an opponent.
 * - A bid: the number of its character cards, the Skull King, the Pirates, the Tigress and the Mermaids, which are the cards that take tricks most surely.
 * - A card: while it has fewer tricks than its bid, the strongest card it may play; once it has its bid, the weakest; the first in the hand on a tie.
 * - Between two rounds, the deal.
 */

/** How strong a card is when a trick is wanted: the Skull King, a Pirate, the Tigress as a Pirate, a Mermaid, then the Jolly Roger, the lead suit and the other suits by their numbers, the escapes last. */
function strength(card: CardType, led: Suit | null): number {
  if (card.kind === "suited") return card.suit === TRUMP ? 600 + card.number : card.suit === led ? 400 + card.number : 200 + card.number
  switch (card.role) {
    case "skull-king":
      return 1000
    case "pirate":
      return 901
    case "tigress":
      return 900
    case "mermaid":
      return 800
    case "escape":
      return 1
  }
}

/** How weak a card is when no more trick is wanted: an Escape, the Tigress as an Escape, the lowest suited card (a standard suit before the Jolly Roger), then the Mermaids, the Pirates and the Skull King. */
function weakness(card: CardType): number {
  if (card.kind === "suited") return card.suit === TRUMP ? 300 + card.number : 100 + card.number
  switch (card.role) {
    case "escape":
      return 0
    case "tigress":
      return 1
    case "mermaid":
      return 500
    case "pirate":
      return 600
    case "skull-king":
      return 700
  }
}

/** The card an absent player plays, and what the Tigress is declared as when it is her: a Pirate when a trick is wanted, an Escape otherwise. */
export function cardFor(s: State, seat: number): { card: number; as: Declaration } {
  const playable = playableOf(s, seat)
  if (playable.length === 0) throw new RangeError("A player of the turn holds a card")
  const wanted = tricksOf(s)[seat]! < (s.bids[s.seats[seat]!] ?? 0)
  const led = ledOf(s)
  let best = playable[0]!
  for (const card of playable.slice(1)) {
    const [mine, theirs] = [typeOf(s, card), typeOf(s, best)]
    if (wanted ? strength(mine, led) > strength(theirs, led) : weakness(mine) < weakness(theirs)) best = card
  }
  return { card: best, as: wanted ? "pirate" : "escape" }
}

/** The bid of an absent player: the number of its character cards. */
export function bidFor(s: State, seat: number): number {
  return s.hands[seat]!.filter((card) => {
    const type = typeOf(s, card)
    return type.kind === "special" && type.role !== "escape"
  }).length
}

/** Plays the current step for `playerId`, who is away. Legal and complete: their step is over when this returns. `NOT_WAITING` when the game is not waiting for them. */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const seat = seatOf(s.seats, playerId)
  switch (stageOf(s)) {
    case "bid":
      bid(ctx, seat, bidFor(s, seat))
      return
    case "play": {
      const { card, as } = cardFor(s, seat)
      playCard(ctx, seat, card, as)
      return
    }
    case "between":
      dealNext(ctx, seat)
      return
    case "over":
      throw new RangeError("Nobody is waited for once the game is over")
  }
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string, at?: number): SkullKingStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  rest(ctx, at)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string, at?: number): State {
  return autoPlayStep(state, playerId, at).state
}
