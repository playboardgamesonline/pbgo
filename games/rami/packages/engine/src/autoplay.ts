import { EngineError } from "@pbgo/engine-kit"
import { discard, draw, layOff, meld } from "./actions"
import { type Ctx, clocked, seatsOf, waitingFor } from "./machine"
import { extended, meldOf, meldValue, penaltyOf } from "./melds"
import { ACE, type Card, OPENING, SUITS } from "./types"

/** The melds a hand holds, found greedily: the runs of each suit, then the sets, then a joker to finish a pair */
export function findMelds(hand: readonly Card[]): Card[][] {
  const left = [...hand]
  const groups: Card[][] = []
  const take = (cards: Card[]) => {
    groups.push(cards)
    for (const card of cards) left.splice(left.indexOf(card), 1)
  }
  for (const suit of SUITS) {
    for (const aceLow of [false, true]) {
      const byRank = new Map<number, Card>()
      for (const card of left) if (card.suit === suit && card.rank !== null) byRank.set(aceLow && card.rank === ACE ? 1 : card.rank, card)
      let run: Card[] = []
      for (let rank = aceLow ? 1 : 2; rank <= (aceLow ? 13 : ACE) + 1; rank++) {
        const card = byRank.get(rank)
        if (card) run.push(card)
        else {
          if (run.length >= 3) take(run)
          run = []
        }
      }
    }
  }
  const ranks = [...new Set(left.filter((card) => card.rank !== null).map((card) => card.rank!))]
  for (const rank of ranks) {
    const bySuit = new Map<string, Card>()
    for (const card of left) if (card.rank === rank && card.suit) bySuit.set(card.suit, card)
    if (bySuit.size >= 3) take([...bySuit.values()])
  }
  for (const rank of ranks) {
    const joker = left.find((card) => card.rank === null)
    if (!joker) break
    const bySuit = new Map<string, Card>()
    for (const card of left) if (card.rank === rank && card.suit) bySuit.set(card.suit, card)
    if (bySuit.size === 2) take([...bySuit.values(), joker])
  }
  return groups.filter((cards) => meldOf(cards, "") !== null)
}

/** The move of an absent player, deterministic: draws from the stock, lays the melds it holds (once they are worth the opening), lays off what fits, then discards a card that is in none of its melds */
function play(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatsOf(s).indexOf(playerId)
  const player = s.players[seat]!
  if (s.turnStep === "draw") draw(ctx, seat, "stock")
  const found = findMelds(player.hand)
  const value = found.reduce((sum, cards) => sum + meldValue(meldOf(cards, "")!), 0)
  if (found.length > 0 && (player.opened || value >= OPENING)) {
    meld(ctx, seat, found.map((cards) => cards.map((card) => card.id)))
    if (s.turnStep !== "play" || s.activePlayer !== seat) return
  }
  if (player.opened) {
    for (let changed = true; changed && s.turnStep === "play" && s.activePlayer === seat; ) {
      changed = false
      for (const card of [...player.hand].sort((a, b) => Number(a.rank === null) - Number(b.rank === null))) {
        const index = s.melds.findIndex((each) => extended(each, card) !== null)
        if (index < 0) continue
        layOff(ctx, seat, card.id, index, false)
        changed = true
        break
      }
    }
    if (s.turnStep !== "play" || s.activePlayer !== seat || player.hand.length === 0) return
  }
  // before the opening the high cards are kept, to reach 51; once opened, the card that would cost the most goes. Never a joker, never a card of a meld it holds
  const hand = player.hand
  const kept = new Set(findMelds(hand).flat().map((card) => card.id))
  const choices = hand.filter((card) => card.id !== s.taken || hand.length === 1)
  const free = choices.filter((card) => card.rank !== null && !kept.has(card.id))
  const plain = free.length > 0 ? free : choices.filter((card) => card.rank !== null)
  const sign = player.opened ? 1 : -1
  const pick = [...(plain.length > 0 ? plain : choices)].sort((a, b) => sign * (penaltyOf(b) - penaltyOf(a)) || a.id.localeCompare(b.id))[0]!
  discard(ctx, seat, pick.id)
}

export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  clocked(ctx, at, () => play(ctx, playerId))
}

export function timeout(ctx: Ctx, at?: number): void {
  const { s } = ctx
  if (s.timer === null) throw new EngineError("INVALID_ACTION")
  clocked(ctx, at, () => {
    const [id] = waitingFor(s)
    if (id) play(ctx, id)
  })
}
