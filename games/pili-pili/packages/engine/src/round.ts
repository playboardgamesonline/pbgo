import { deal, issueIds, noteEvent, openSubmissions, playerAt, removeFrom, revealSubmissions, ROUND_DEAL_SECONDS, shuffle, startTimer } from "@pbgo/engine-kit"
import { CATALOGUE } from "./catalogue"
import { MISSION_KEYS, MISSIONS } from "./missions"
import type { MissionSet } from "./options"
import {
  type Ctx,
  dealOf,
  faceOf,
  isHot,
  isKind,
  isOver,
  keyOf,
  lookSeconds,
  missionOf,
  neighbour,
  orderFrom,
  sortHand,
  totalsOf,
  tricksOf,
  winnerOf,
  winnersOf,
} from "./machine"
import type { Play, Row } from "./types"

/**
 * How a round goes: the deal, what the mission does once the bets are in, the tricks and the score. A move of a player changes something, then these play on until the game needs a player.
 */

/** The Mission cards a table plays with, as indexes of `MISSION_KEYS`: every one, the standard ones only, or none (p. 4). */
export function missionSetOf(set: MissionSet): number[] {
  if (set === "none") return []
  return MISSION_KEYS.flatMap((key, index) => (set === "all" || !MISSIONS[key].expert ? [index] : []))
}

/** The top Mission card, the pile shuffled anew from the table's missions when it is empty (reading "The end of the Mission pile"); `null` for a table with no mission. */
function drawMission(ctx: Ctx): number | null {
  const { s } = ctx
  const set = missionSetOf(s.options.missions as MissionSet)
  if (set.length === 0) return null
  if (s.missions.length === 0) s.missions = shuffle(set, ctx.rng)
  return s.missions.shift()!
}

/**
 * Deals round `round`, `dealer` dealing (p. 4): the top Mission card is turned over (or `forced`, a debug command's), the 56 cards are gathered and go back into hiding, so they hold new ids, they are shuffled
 * and the mission's number of cards is dealt to each player, the rest set aside face down, and the bets open. With Three seconds and Blind the hands are shown for the look: when the time `at` is known, once the
 * boards have dealt them (`showHands`), at once otherwise.
 */
export function dealRound(ctx: Ctx, round: number, dealer: number, at?: number, forced?: number | null): void {
  const { s } = ctx
  s.round = round
  s.dealer = dealer
  delete s.break
  delete s.dealClock
  delete s.lookClock
  s.mission = forced === undefined ? drawMission(ctx) : forced
  s.ids = issueIds(CATALOGUE.length, ctx.idsRng)
  const cards = dealOf(s)
  const dealt = deal(shuffle(s.ids, ctx.rng), s.seats.length, cards)
  s.hands = dealt.hands.map((hand) => sortHand(s, hand))
  s.deck = dealt.pile
  s.stage = "bet"
  s.bets = s.seats.map(() => null)
  s.passes = {}
  s.partners = {}
  s.together = {}
  s.gives = {}
  s.trick = []
  s.taken = []
  s.swapWith = null
  s.look = false
  if (lookSeconds(s) !== null) {
    if (at === undefined) s.look = true
    else s.dealClock = startTimer(at, ROUND_DEAL_SECONDS)
  }
  noteEvent(ctx, { kind: "round", number: round, dealer: playerAt(s.seats, dealer), mission: missionOf(s)?.key ?? null, cards })
}

/** The hands of Three seconds or Blind are dealt on every board: they are shown to their owners from `at`, for the length of the look. */
export function showHands(ctx: Ctx, at: number): void {
  const { s } = ctx
  const seconds = lookSeconds(s)
  if (!s.dealClock || seconds === null) return
  delete s.dealClock
  s.look = true
  s.lookClock = startTimer(at, seconds)
}

/** The look of Three seconds or Blind is over: the hands are hidden from their owners. */
export function endLook(ctx: Ctx): void {
  const { s } = ctx
  if (!s.look) return
  s.look = false
  delete s.lookClock
  noteEvent(ctx, { kind: "hidden" })
}

/** `seat` gives `cards` of their hand to `to`: only the two read which (p. 14). */
function hand(ctx: Ctx, seat: number, to: number, cards: readonly number[]): void {
  const { s } = ctx
  const [by, them] = [playerAt(s.seats, seat), playerAt(s.seats, to)]
  noteEvent(ctx, { kind: "passed", by, to: them, count: cards.length, cards: cards.map((card) => keyOf(s, card)) }, { to: [by, them], masked: { kind: "passed", by, to: them, count: cards.length } })
}

/** Moves the cards every seat gives, all at once: each seat's `given` leaves its hand and joins the hand of its neighbour in `direction`. */
function passAll(ctx: Ctx, given: readonly (readonly number[])[], direction: "cw" | "ccw"): void {
  const { s } = ctx
  for (const [seat, cards] of given.entries()) for (const card of cards) removeFrom(s.hands[seat]!, card)
  for (const [seat, cards] of given.entries()) {
    const to = neighbour(s, seat, direction)
    s.hands[to] = sortHand(s, [...s.hands[to]!, ...cards])
    hand(ctx, seat, to, cards)
  }
}

/**
 * The last bet is in: the look ends, and the mission does what it does after the bets (pp. 14–18): the hands are passed (Pass the hand) or each player chooses the cards they pass, each draws a card from the
 * cards set aside (One more card), or each picks a partner; then the dealer leads the first trick.
 */
export function afterBets(ctx: Ctx): void {
  const { s } = ctx
  endLook(ctx)
  const mission = missionOf(s)?.mission
  s.stage = "play"
  if (mission?.kind === "pass") {
    s.stage = "pass"
    s.passes = openSubmissions(s.seats)
  } else if (mission?.kind === "pass-hand") {
    passAll(
      ctx,
      s.hands.map((held) => [...held]),
      mission.direction,
    )
  } else if (mission?.kind === "one-more") {
    for (const seat of orderFrom(s, s.dealer)) {
      const card = s.deck.shift()
      if (card === undefined) throw new RangeError("One more card draws from the cards set aside")
      s.hands[seat] = sortHand(s, [...s.hands[seat]!, card])
      const by = playerAt(s.seats, seat)
      noteEvent(ctx, { kind: "drawn", by, card: keyOf(s, card) }, { to: [by], masked: { kind: "drawn", by } })
    }
  } else if (mission?.kind === "partner") {
    s.stage = "partner"
    s.partners = openSubmissions(s.seats)
  }
  if (s.stage === "play" && isKind(s, "together")) s.together = openSubmissions(s.seats)
}

/** Every player has chosen the cards they pass: they are passed, all at once, and the dealer leads the first trick. */
export function resolvePasses(ctx: Ctx): void {
  const { s } = ctx
  const mission = missionOf(s)?.mission
  if (mission?.kind !== "pass") throw new RangeError("Cards are chosen to pass with a passing mission only")
  passAll(ctx, revealSubmissions(s.passes, s.seats), mission.direction)
  s.passes = {}
  s.stage = "play"
}

/** Every player has picked a partner: the picks are shown, and the dealer leads the first trick. */
export function resolvePartners(ctx: Ctx): void {
  const { s } = ctx
  noteEvent(ctx, { kind: "partners", partners: revealSubmissions(s.partners, s.seats) })
  s.stage = "play"
}

/** `play` joins the trick going on: the card leaves its player's hand, face up for everybody. */
export function place(ctx: Ctx, play: Play): void {
  const { s } = ctx
  removeFrom(s.hands[play.seat]!, play.card)
  s.trick.push(play)
  noteEvent(ctx, { kind: "play", by: playerAt(s.seats, play.seat), card: faceOf(s, play.card), ...(play.value === undefined ? {} : { value: play.value }) })
}

/** Together: every player has chosen; the cards are turned over in the order of the table from the leader, and the trick is taken. */
export function resolveTogether(ctx: Ctx, leader: number): void {
  const { s } = ctx
  const chosen = revealSubmissions(s.together, s.seats)
  for (const seat of orderFrom(s, leader)) {
    const { card, value } = chosen[seat]!
    place(ctx, value === undefined ? { seat, card } : { seat, card, value })
  }
  s.together = {}
}

/**
 * The trick going on is complete: the highest card wins it (p. 5), its player takes it and leads the next one. After the last trick the round is scored; with Swap, after any other, the winner picks a player
 * to swap a card with (reading "Swap after the last trick").
 */
export function takeTrick(ctx: Ctx): void {
  const { s } = ctx
  const winner = winnerOf(s, s.trick)
  const hot = isHot(s, s.trick)
  s.taken.push(s.trick)
  s.trick = []
  noteEvent(ctx, { kind: "trick", winner: playerAt(s.seats, winner.seat), card: faceOf(s, winner.card), ...(hot ? { hot } : {}) })
  if (s.hands.every((held) => held.length === 0)) return scoreRound(ctx)
  if (isKind(s, "swap")) s.stage = "pick"
  else if (isKind(s, "together")) s.together = openSubmissions(s.seats)
}

/** Swap: both players have chosen the card they give; the cards change hands and the winner leads the next trick. */
export function resolveGives(ctx: Ctx, winner: number, other: number): void {
  const { s } = ctx
  const [a, b] = [playerAt(s.seats, winner), playerAt(s.seats, other)]
  const [mine, theirs] = [s.gives[a]!, s.gives[b]!]
  removeFrom(s.hands[winner]!, mine)
  removeFrom(s.hands[other]!, theirs)
  s.hands[winner] = sortHand(s, [...s.hands[winner]!, theirs])
  s.hands[other] = sortHand(s, [...s.hands[other]!, mine])
  noteEvent(ctx, { kind: "swapped", players: [a, b], cards: [keyOf(s, mine), keyOf(s, theirs)] }, { to: [a, b], masked: { kind: "swapped", players: [a, b] } })
  s.gives = {}
  s.swapWith = null
  s.stage = "play"
}

/**
 * The Pilis each seat takes for the round, before Bet kept, Pilis back gives any back (pp. 5, 17–19): one for each trick between its bet and its tricks; one for each trick won that holds a hot number; one
 * for the first trick and one for the last; and with Partner, the Pilis of the player it picked as well.
 */
export function penaltiesOf(ctx: Ctx | { s: Ctx["s"] }, bets: readonly number[], tricks: readonly number[]): number[] {
  const { s } = ctx
  const own = bets.map((bet, seat) => Math.abs(bet - tricks[seat]!))
  if (isKind(s, "hot")) for (const trick of s.taken) if (isHot(s, trick)) own[winnerOf(s, trick).seat]! += 1
  if (isKind(s, "first-last") && s.taken.length > 0) {
    own[winnerOf(s, s.taken[0]!).seat]! += 1
    own[winnerOf(s, s.taken.at(-1)!).seat]! += 1
  }
  if (!isKind(s, "partner")) return own
  const partners = revealSubmissions(s.partners, s.seats)
  return own.map((pilis, seat) => pilis + own[s.seats.indexOf(partners[seat]!)]!)
}

/**
 * The last trick is taken: the round is scored, a row of the score sheet. Each seat takes its Pilis; with Bet kept, Pilis back, a seat that won exactly its bet gives back as many Pilis as its bet, never going
 * under 0 (p. 16, reading "Pilis given back"). After the round in which a player reaches 6 Pilis, the game is over (p. 5).
 */
function scoreRound(ctx: Ctx): void {
  const { s } = ctx
  const bets = s.bets.map((bet) => bet ?? 0)
  const tricks = tricksOf(s)
  const before = totalsOf(s)
  const taken = penaltiesOf(ctx, bets, tricks)
  const kept = isKind(s, "bet-kept")
  const pilis = taken.map((count, seat) => {
    const back = kept && bets[seat] === tricks[seat] ? bets[seat]! : 0
    return Math.max(0, before[seat]! + count - back) - before[seat]!
  })
  const row: Row = { mission: s.mission, bets, tricks, pilis }
  s.sheet.push(row)
  s.stage = "scored"
  noteEvent(ctx, { kind: "scored", round: s.round, mission: missionOf(s)?.key ?? null, bets, tricks, pilis })
  if (isOver(s)) noteEvent(ctx, { kind: "over", winners: winnersOf(s) })
}
