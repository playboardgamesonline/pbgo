import { deal, issueIds, noteEvent, removeFrom, shuffle } from "@pbgo/engine-kit"
import { ABSOLUTES, CATALOGUE, type CardKey, timingOf, valueOf } from "./catalogue"
import { type Ctx, choosable, frontOf, idOf, isOver, keyOf, leftOf, nextSeat, outcomeOf, roundWinnerOf, sortHand, targetsOf, winnersOf } from "./machine"
import type { State } from "./types"

/** How a round goes: the teams, the deal, a card that lands in front of a player and its effect, the end of a bout and of the round. */

/** The cards of a full hand, Absolute included: 5 at four, 4 at six; at five, 5 for the team of three and 4 for the team of two. */
export function handSize(teams: readonly number[], seat: number): number {
  if (teams.length === 4) return 5
  if (teams.length === 6) return 4
  return teams.filter((team) => team === teams[seat]).length === 3 ? 5 : 4
}

/**
 * The teams that the Absolutes make, by seat. At four and five the highest and the lowest play together (team 0) against the others (team 1); at six 30 plays with 35 (team 0), 31 with 34 (team 1) and 32 with
 * 33 (team 2).
 */
export function teamsOf(absolutes: readonly CardKey[]): number[] {
  const order = [...absolutes].sort((a, b) => valueOf(a) - valueOf(b))
  const last = order.length - 1
  return absolutes.map((key) => {
    const place = order.indexOf(key)
    const pair = Math.min(place, last - place)
    return absolutes.length === 6 ? pair : Math.min(pair, 1)
  })
}

const idAt = (s: State, index: number): number => s.ids[index]!

function clear(ctx: Ctx, round: number): void {
  const { s } = ctx
  s.round = round
  s.bout = 1
  delete s.break
  s.ids = issueIds(CATALOGUE.length, ctx.idsRng)
  s.table = []
  s.law = null
  s.discard = []
  s.next = null
}

/** Deals `cards` (ids) to the seats, `count(seat)` to each; what is left is set aside. */
function dealHands(ctx: Ctx, cards: readonly number[], count: (seat: number) => number): void {
  const { s } = ctx
  let pile = shuffle([...cards], ctx.rng)
  for (const seat of s.seats.keys()) {
    const dealt = deal(pile, 1, count(seat))
    s.hands[seat] = sortHand(s, [...s.hands[seat]!, ...dealt.hands[0]!])
    pile = dealt.pile
  }
  s.rest = pile
}

/** The first round: an Absolute for each player, face up, which makes the teams and says who starts; then the rest of each hand, from the 29 other cards. The Absolutes left over stay in the box. */
export function firstRound(ctx: Ctx): void {
  const { s } = ctx
  clear(ctx, 1)
  const absolutes = shuffle([...ABSOLUTES], ctx.rng).slice(0, s.seats.length)
  s.teams = teamsOf(absolutes)
  const others = CATALOGUE.flatMap((key, index) => (ABSOLUTES.includes(key) ? [] : [index]))
  s.cards = [...others, ...absolutes.map((key) => CATALOGUE.indexOf(key)).sort((a, b) => a - b)]
  s.hands = absolutes.map((key) => [idAt(s, CATALOGUE.indexOf(key))])
  s.starter = absolutes.reduce((best, key, seat) => (valueOf(key) > valueOf(absolutes[best]!) ? seat : best), 0)
  noteEvent(ctx, { kind: "teams", absolutes, teams: [...s.teams] })
  dealHands(
    ctx,
    others.map((index) => idAt(s, index)),
    (seat) => handSize(s.teams, seat) - 1,
  )
  start(ctx)
}

/** A round after the first: every card of the game is shuffled, the Absolutes too, and the player who won the last round starts. */
export function nextRound(ctx: Ctx): void {
  const { s } = ctx
  const starter = s.sheet.at(-1)!.seat
  clear(ctx, s.round + 1)
  s.starter = starter
  s.hands = s.seats.map(() => [])
  dealHands(
    ctx,
    s.cards.map((index) => idAt(s, index)),
    (seat) => handSize(s.teams, seat),
  )
  start(ctx)
}

function start(ctx: Ctx): void {
  const { s } = ctx
  s.stage = { kind: "play", seat: s.starter, front: s.starter }
  noteEvent(ctx, { kind: "round", number: s.round, starter: idOf(s, s.starter), cards: s.hands.map((hand) => hand.length) })
}

/** The next player with no card in front of them plays; when everybody has one, the bout ends. */
export function advance(ctx: Ctx): void {
  const { s } = ctx
  const seat = nextSeat(s)
  if (seat === undefined) endBout(ctx)
  else s.stage = { kind: "play", seat, front: seat }
}

/** The effect of `card` changes nothing: the game goes on. */
function idle(ctx: Ctx, seat: number, card: CardKey): void {
  noteEvent(ctx, { kind: "idle", by: idOf(ctx.s, seat), card })
  advance(ctx)
}

/** The lightning of the card that has just landed in front of `seat`: `seat` resolves it, whoever played the card. An effect that cannot be applied is skipped. */
export function trigger(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const key = keyOf(s, frontOf(s, seat)!.card)
  if (timingOf(key) !== "now") return advance(ctx)
  // The Dream does something only when it is played in front of another player, which `play` sees to
  if (key === "dream") return idle(ctx, seat, key)
  s.stage = key === "law" ? { kind: "law", seat } : key === "jealousy" ? { kind: "jealousy", seat } : key === "wrath" ? { kind: "wrath", seat } : key === "betrayal" ? { kind: "betrayal", seat } : key === "secret" ? { kind: "secret", seat } : { kind: "absolute", seat }
  // The Law has nobody to bind once everybody has a card in front of them
  if (key === "law" ? nextSeat(s) === undefined : targetsOf(s, seat).length === 0) idle(ctx, seat, key)
}

/** The Law ends when it leaves the table. */
export function lift(ctx: Ctx, card: number): void {
  if (keyOf(ctx.s, card) === "law") ctx.s.law = null
}

/** The end of a bout: the winning card and those the effects discard leave together, the others go back to the hand of the player they lie in front of; then Luck asks for a card, when it was discarded. */
function endBout(ctx: Ctx): void {
  const { s } = ctx
  const { winner, gone } = outcomeOf(s)
  const pride = s.table.find((play) => keyOf(s, play.card) === "pride")
  const luck = s.table.find((play) => keyOf(s, play.card) === "luck" && gone.has(play.card))
  const starter = pride ? leftOf(s, pride.seat) : winner.seat
  const leaving = s.table.filter((play) => gone.has(play.card))
  const staying = s.table.filter((play) => !gone.has(play.card))
  noteEvent(ctx, {
    kind: "bout",
    winner: idOf(s, winner.seat),
    discarded: leaving.map(({ seat, card }) => ({ player: idOf(s, seat), card: keyOf(s, card), wins: card === winner.card, by: gone.get(card)!.map((by) => keyOf(s, by)) })),
    back: staying.map(({ seat, card }) => ({ player: idOf(s, seat), card: keyOf(s, card) })),
    starter: idOf(s, starter),
    pride: !!pride,
  })
  for (const { seat, card } of leaving) {
    s.discard.push(card)
    s.shed[seat] = s.shed[seat]! + 1
  }
  for (const { seat, card } of staying) s.hands[seat] = sortHand(s, [...s.hands[seat]!, card])
  s.bouts[winner.seat] = s.bouts[winner.seat]! + 1
  s.table = []
  s.law = null
  s.next = { winner: winner.seat, starter }
  if (luck) {
    s.stage = { kind: "luck", seat: luck.seat }
    if (choosable(s, luck.seat).length > 0) return
  }
  closeBout(ctx)
}

/** `seat` discards `card` thanks to Luck. Its own effect is not played: it was not in play. */
export function discardForLuck(ctx: Ctx, seat: number, card: number): void {
  const { s } = ctx
  removeFrom(s.hands[seat]!, card)
  s.discard.push(card)
  s.shed[seat] = s.shed[seat]! + 1
  noteEvent(ctx, { kind: "luck", by: idOf(s, seat), card: keyOf(s, card) })
  closeBout(ctx)
}

/** The bout is over: the round is won, or the next bout starts. */
function closeBout(ctx: Ctx): void {
  const { s } = ctx
  const seat = roundWinnerOf(s)
  if (seat === null) {
    s.bout += 1
    s.starter = s.next!.starter
    s.next = null
    s.stage = { kind: "play", seat: s.starter, front: s.starter }
    return
  }
  s.next = null
  s.sheet.push({ team: s.teams[seat]!, seat })
  s.stage = { kind: "scored" }
  noteEvent(ctx, { kind: "won", round: s.round, by: idOf(s, seat), team: s.teams[seat]!, cards: s.hands[seat]!.length })
  if (isOver(s)) noteEvent(ctx, { kind: "over", winners: winnersOf(s) })
}
