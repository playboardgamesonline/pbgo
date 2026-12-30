import { EngineError, type SentAction, noteEvent, refusal, seatAtTable } from "@pbgo/engine-kit"
import { type Ctx, clocked, halvesOf, isBout, isOver, NEEDED, seatsOf } from "./machine"
import { afterContract, redeal, startPlay, startTricks } from "./round"
import { refusalOf, winningPlay } from "./rules"
import { type Action, type Card, CONTRACTS, type Contract, HANDFUL_BONUS, HANDFUL_LEVELS, HANDFUL_SIZES, type HandfulLevel, KING, MULTIPLIER, SLAM_BONUS } from "./types"

const isContract = (value: unknown): value is Contract => typeof value === "string" && (CONTRACTS as readonly string[]).includes(value)

/** The contracts still open: higher than the highest said */
export const openContracts = (current: Contract | null): Contract[] => CONTRACTS.filter((contract) => current === null || MULTIPLIER[contract] > MULTIPLIER[current])

/** Each player once, from the player after the dealer: pass, or a contract higher than the one said before. When all passed, the cards are dealt again */
export function bid(ctx: Ctx, seat: number, said: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  if (said !== "pass" && !(isContract(said) && openContracts(s.contract).includes(said))) throw new EngineError("INVALID_BID")
  s.said[seat] = said
  noteEvent(ctx, { type: "bid", playerId: s.players[seat]!.id, said })
  if (said !== "pass") {
    s.contract = said
    s.taker = seat
  }
  const n = s.players.length
  if (s.said.every((each) => each !== null)) {
    if (s.taker === null) return redeal(ctx)
    if (n === 5) {
      s.phase = "calling"
      s.activePlayer = s.taker
      return
    }
    return afterContract(ctx)
  }
  s.activePlayer = (seat + 1) % n
}

/** The cards the taker may call at 5 players: a king they do not hold, or a queen when they hold the four kings */
export function callable(s: Ctx["s"], seat: number): string[] {
  const hand = s.players[seat]!.hand
  const kings = hand.filter((card) => card.suit !== "trump" && card.suit !== "excuse" && card.rank === KING).length
  const rank = kings === 4 ? KING - 1 : KING
  return ["clubs", "diamonds", "spades", "hearts"].map((suit) => `${suit}-${rank}`).filter((id) => !hand.some((card) => card.id === id))
}

/** At 5 players the taker calls a king: whoever holds it is their partner, secretly, until it is played (in the chien, the taker plays alone) */
export function call(ctx: Ctx, seat: number, cardId: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  if (typeof cardId !== "string" || !callable(s, seat).includes(cardId)) throw new EngineError("INVALID_CALL")
  s.called = cardId
  const holder = s.players.findIndex((player) => player.hand.some((card) => card.id === cardId))
  s.partner = holder >= 0 ? holder : null
  noteEvent(ctx, { type: "called", playerId: s.players[seat]!.id, king: cardId })
  afterContract(ctx)
}

/** The cards the taker may put aside: no king, no bout, no trump unless the other cards are too few */
export function discardable(hand: readonly Card[], count: number): Card[] {
  const plain = hand.filter((card) => card.suit !== "trump" && card.suit !== "excuse" && card.rank !== KING)
  if (plain.length >= count) return plain
  return [...plain, ...hand.filter((card) => card.suit === "trump" && !isBout(card))]
}

/** The taker of a petite or a garde puts aside as many cards as the chien held */
export function discard(ctx: Ctx, seat: number, cardIds: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  const player = s.players[seat]!
  const count = s.chien.length
  if (!Array.isArray(cardIds) || cardIds.length !== count || new Set(cardIds).size !== count) throw new EngineError("INVALID_DISCARD")
  const allowed = discardable(player.hand, count)
  const cards = cardIds.map((id) => allowed.find((card) => card.id === id))
  if (cards.some((card) => !card)) throw new EngineError("INVALID_DISCARD")
  s.aside = cards as Card[]
  player.hand = player.hand.filter((card) => !cardIds.includes(card.id))
  s.chien = []
  // the called king was in the chien: the taker plays alone
  if (s.called && s.aside.some((card) => card.id === s.called)) s.partner = null
  noteEvent(ctx, { type: "discarded", playerId: player.id, count })
  startPlay(ctx)
}

/** The taker says, before the first trick, whether they announce a chelem: when they do, they lead it */
export function slam(ctx: Ctx, seat: number, announce: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  if (typeof announce !== "boolean") throw new EngineError("INVALID_ACTION")
  noteEvent(ctx, { type: "slamSaid", playerId: s.players[seat]!.id, announced: announce })
  startTricks(ctx, announce)
}

const isTrumpLike = (card: Card) => card.suit === "trump" || card.suit === "excuse"

/** The poignées a player may still show: before their first card, once a round, the levels their trumps reach (the excuse counts as one trump) */
export function handfulsOf(s: Ctx["s"], seat: number): HandfulLevel[] {
  if (!s.options.handful || s.phase !== "playing" || s.tricksPlayed > 0 || seat !== s.activePlayer) return []
  if ((s.handfuls ?? []).some((shown) => shown.seat === seat)) return []
  const held = s.players[seat]!.hand.filter(isTrumpLike).length
  const sizes = HANDFUL_SIZES[s.players.length]!
  return HANDFUL_LEVELS.filter((_, i) => held >= sizes[i]!)
}

/**
 * A player shows a poignée on their first turn, before their card: exactly 10, 13 or 15 trumps at 4 players (13, 15, 18 at 3; 8, 10, 13 at 5). The excuse may stand for a trump, but only when the player holds no other
 * trump: shown with it, the poignée says that all their trumps are on the table. It is worth 20, 30 or 40 to the side that wins the round
 */
export function handful(ctx: Ctx, seat: number, cardIds: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  const levels = handfulsOf(s, seat)
  if (levels.length === 0) throw new EngineError("INVALID_ACTION")
  const hand = s.players[seat]!.hand
  if (!Array.isArray(cardIds) || new Set(cardIds).size !== cardIds.length) throw new EngineError("INVALID_HANDFUL")
  const cards = cardIds.map((id) => hand.find((card) => card.id === id))
  if (cards.some((card) => !card || !isTrumpLike(card))) throw new EngineError("INVALID_HANDFUL")
  const level = HANDFUL_LEVELS[HANDFUL_SIZES[s.players.length]!.indexOf(cardIds.length)]
  if (!level || !levels.includes(level)) throw new EngineError("INVALID_HANDFUL")
  const shown = cards as Card[]
  const hidden = hand.filter((card) => card.suit === "trump" && !cardIds.includes(card.id))
  if (shown.some((card) => card.suit === "excuse") && hidden.length > 0) throw new EngineError("INVALID_HANDFUL")
  s.handfuls = [...(s.handfuls ?? []), { seat, level, cards: shown }]
  noteEvent(ctx, { type: "handfulShown", playerId: s.players[seat]!.id, level, cards: shown })
}

export function playCard(ctx: Ctx, seat: number, cardId: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  const player = s.players[seat]!
  const card = player.hand.find((held) => held.id === cardId)
  if (!card) throw new EngineError("UNKNOWN_CARD")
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
  if (card.id === s.called && seat === s.partner && !s.partnerKnown) {
    s.partnerKnown = true
    noteEvent(ctx, { type: "partnerKnown", playerId: player.id })
  }
  s.activePlayer = (seat + 1) % s.players.length
  if (s.trick.length === s.players.length) endTrick(ctx)
}

function endTrick(ctx: Ctx): void {
  const { s } = ctx
  const ids = seatsOf(s)
  const last = s.players.every((player) => player.hand.length === 0)
  const winners = s.winners ?? []
  const leader = ids.indexOf(s.trick[0]!.playerId)
  // a side that won every trick and leads the excuse in the last one takes it with the excuse: the chelem is not lost for want of a card
  const excuseTakesLast = last && s.trick[0]!.card.suit === "excuse" && winners.length === s.tricksPlayed && winners.every((seat) => withTaker(s, seat) === withTaker(s, leader))
  const winnerId = excuseTakesLast ? s.trick[0]!.playerId : winningPlay(s.trick).playerId
  const winner = ids.indexOf(winnerId)
  for (const played of s.trick) {
    const owner = ids.indexOf(played.playerId)
    // the excuse stays with its player's side, but at the last trick, where it goes to the winner
    if (played.card.suit === "excuse" && !last) {
      s.players[owner]!.taken.push(played.card)
      s.excuse = { owner, winner }
    } else s.players[winner]!.taken.push(played.card)
  }
  if (last && s.trick.some((played) => played.card.id === "trump-1")) s.petitAuBout = winner
  // in a chelem whose last trick the excuse took, the petit is au bout in the trick before
  const before = s.lastTrick
  if (excuseTakesLast && before?.cards.some((played) => played.card.id === "trump-1")) {
    const seat = ids.indexOf(before.winnerId)
    if (withTaker(s, seat) === withTaker(s, winner)) s.petitAuBout = seat
  }
  s.winners = [...winners, winner]
  s.lastTrick = { cards: s.trick, winnerId }
  s.trick = []
  s.tricksPlayed += 1
  s.activePlayer = winner
  noteEvent(ctx, { type: "trickWon", playerId: winnerId })
  if (last) endRound(ctx)
}

/** Whether a seat plays with the taker this round */
export const withTaker = (s: Ctx["s"], seat: number): boolean => seat === s.taker || seat === s.partner

/**
 * The round is scored. The taker's side counts its cards (and the cards put aside, but in a garde contre), the excuse's side gives a half point to the side that won its trick; it needs 56 points with no bout, 51 with one,
 * 41 with two, 36 with three. The contract is worth 25 and the points over or under, the petit won in the last trick 10 more for the side that won it, all times the contract (1, 2, 4, 6). Each defender pays it to the
 * taker's side or is paid by it: the taker gets the rest (at 5 players the partner gets one share)
 */
function endRound(ctx: Ctx): void {
  const { s } = ctx
  const contract = s.contract!
  const cards = s.players.flatMap((player, seat) => (withTaker(s, seat) ? player.taken : []))
  if (contract !== "gardeContre") cards.push(...s.aside)
  let halves = cards.reduce((sum, card) => sum + halvesOf(card), 0)
  if (s.excuse && withTaker(s, s.excuse.owner) !== withTaker(s, s.excuse.winner)) halves += withTaker(s, s.excuse.owner) ? -1 : 1
  const bouts = cards.filter(isBout).length
  const needed = NEEDED[bouts]!
  const points = halves / 2
  const made = points >= needed
  const multiplier = MULTIPLIER[contract]
  const petitAuBout = s.petitAuBout === null ? 0 : (withTaker(s, s.petitAuBout) ? 10 : -10) * multiplier
  // the poignées go to the side that wins the round, whoever showed them; neither they nor the chelem are multiplied by the contract
  const handfulPoints = (s.handfuls ?? []).reduce((sum, shown) => sum + HANDFUL_BONUS[shown.level], 0) * (made ? 1 : -1)
  const winners = s.winners ?? []
  const takerTricks = winners.filter((seat) => withTaker(s, seat)).length
  const allTaker = winners.length > 0 && takerTricks === winners.length
  const allDefence = winners.length > 0 && takerTricks === 0
  const slamPoints = s.slam != null ? (allTaker ? SLAM_BONUS.announced : SLAM_BONUS.missed) : allTaker ? SLAM_BONUS.unannounced : allDefence ? -SLAM_BONUS.unannounced : 0
  const share = (made ? 1 : -1) * (25 + Math.round(Math.abs(points - needed))) * multiplier + petitAuBout + handfulPoints + slamPoints
  const defenders = s.players.filter((_, seat) => !withTaker(s, seat)).length
  const scores = s.players.map((_, seat) => {
    if (!withTaker(s, seat)) return -share
    if (s.partner === null || s.partner === s.taker) return share * defenders
    return seat === s.taker ? share * (defenders - 1) : share
  })
  s.players.forEach((player, seat) => player.scores.push(scores[seat]!))
  noteEvent(ctx, {
    type: "roundScored",
    takerId: s.players[s.taker!]!.id,
    partnerId: s.partner === null ? null : s.players[s.partner]!.id,
    contract,
    points,
    needed,
    bouts,
    petitAuBout,
    handful: handfulPoints,
    slam: slamPoints,
    made,
    scores,
  })
  if (s.players[0]!.scores.length >= s.options.rounds) {
    s.phase = "over"
    return
  }
  // the break before the next round (`rounds` of the flow): its clock deals it
  s.phase = "between"
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const phase = { bid: "bidding", call: "calling", discard: "discarding", slam: "slam", handful: "playing", playCard: "playing" }[action.type as "bid"]
  if (s.phase !== phase) throw refusal(action.type === "playCard" ? "play a card" : action.type === "handful" ? "show a poignée" : action.type)
  const seat = seatAtTable(seatsOf(s), action.playerId)
  clocked(ctx, action.at, () => {
    switch (action.type) {
      case "bid":
        return bid(ctx, seat, action.said)
      case "call":
        return call(ctx, seat, action.cardId)
      case "discard":
        return discard(ctx, seat, action.cardIds)
      case "slam":
        return slam(ctx, seat, action.announce)
      case "handful":
        return handful(ctx, seat, action.cardIds)
      case "playCard":
        return playCard(ctx, seat, action.cardId)
    }
  })
  if (isOver(s)) s.timer = null
}


