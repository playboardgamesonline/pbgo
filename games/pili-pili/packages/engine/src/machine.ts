import { type StepContext, closeStep, faceOfId, keyOfId, leaders, openStep, pendingSubmissions, playOrder, playerAt, seatOf, sumRounds, trickWinner, type TrickRules } from "@pbgo/engine-kit"
import { CATALOGUE, type CardKey, JOKER, JOKER_MAX, numberOf } from "./catalogue"
import { LOOK_SECONDS, type Mission, type MissionKey, PLAIN_DEAL, missionAt } from "./missions"
import { PILI_LIMIT } from "./options"
import type { Face, PiliPiliEvent, Play, Row, State } from "./types"

/**
 * The machinery every rule is written with: one step is `open` (a private copy of the state), a few mutations, then `close` (the new state and what happened). Nothing mutates the state that came in, and
 * nothing draws from `Math.random`. This file also works out from the state what it does not store: the mission's rules, who bets and who plays, who wins a trick, the tricks and the Pilis of each player.
 */

/** What a step works on: `s` is a copy of the state, `rng` shuffles, `idsRng` issues the ids of a deal; `events` is what happened so far. */
export type Ctx = StepContext<State, PiliPiliEvent, "rng" | "idsRng">

export const open = (state: State): Ctx => openStep<State, PiliPiliEvent, "rng" | "idsRng">(state, ["rng", "idsRng"])

export const close = (ctx: Ctx) => closeStep(ctx)

/** The game ends after the round in which a player reaches this many Pilis (p. 5): the table's own number when it has one. */
export const limitOf = (s: Pick<State, "goal">): number => s.goal ?? PILI_LIMIT

// --- Cards

/** The face of the card that holds `id`. An id nobody holds is a bug of the engine. */
export const keyOf = (s: Pick<State, "ids">, id: number): CardKey => keyOfId(s.ids, CATALOGUE, id)

/** The card that holds `id`, as a view shows it. */
export const faceOf = (s: Pick<State, "ids">, id: number): Face => faceOfId(s.ids, CATALOGUE, id)

/** Whether the card that holds `id` is the Joker. */
export const isJoker = (s: Pick<State, "ids">, id: number): boolean => keyOf(s, id) === JOKER

/** The number printed on the card that holds `id`, `null` for the Joker. */
export const printedOf = (s: Pick<State, "ids">, id: number): number | null => numberOf(keyOf(s, id))

/** A hand sorted by number, the Joker last: the order a hand is shown in, and the places Blind plays by (reading "Playing blind"). */
export function sortHand(s: Pick<State, "ids">, hand: readonly number[]): number[] {
  const rank = (id: number) => printedOf(s, id) ?? JOKER_MAX + 1
  return [...hand].sort((a, b) => rank(a) - rank(b))
}

// --- The mission

/** The mission of the round, `null` with no mission. */
export function missionOf(s: Pick<State, "mission">): { key: MissionKey; mission: Mission } | null {
  return s.mission === null ? null : missionAt(s.mission)
}

/** Whether the round's mission is of `kind`. */
export const isKind = (s: Pick<State, "mission">, kind: Mission["kind"]): boolean => missionOf(s)?.mission.kind === kind

/** The cards dealt to each player this round: the number of the mission, five with none (p. 4). */
export const dealOf = (s: Pick<State, "mission">): number => missionOf(s)?.mission.deal ?? PLAIN_DEAL

/** The tricks played this round: the cards dealt, and one more with One more card (p. 15, reading "The bet rule with One more card"). */
export const tricksToPlay = (s: Pick<State, "mission">): number => dealOf(s) + (isKind(s, "one-more") ? 1 : 0)

/** How long the look of the round lasts, in seconds: Three seconds and Blind; `null` for any other round. */
export function lookSeconds(s: Pick<State, "mission">): number | null {
  const kind = missionOf(s)?.mission.kind
  return kind === undefined ? null : (LOOK_SECONDS[kind] ?? null)
}

// --- Seats

/** The seat after `seat` in `direction`: clockwise is the next seat, counter-clockwise the one before (reading "The direction of the arrows"). */
export function neighbour(s: Pick<State, "seats">, seat: number, direction: "cw" | "ccw"): number {
  const n = s.seats.length
  return direction === "cw" ? (seat + 1) % n : (seat + n - 1) % n
}

/** The seats in the order of a turn round the table that `first` starts. */
export const orderFrom = (s: Pick<State, "seats">, first: number): number[] => playOrder(s.seats, playerAt(s.seats, first)).map((id) => seatOf(s.seats, id))

// --- Bets

/** The order the bets are made in: the dealer, then clockwise (p. 4). */
export const betOrder = (s: Pick<State, "seats" | "dealer">): number[] => orderFrom(s, s.dealer)

/** Who bets next; `undefined` once every bet is in. */
export const nextBettorOf = (s: Pick<State, "seats" | "dealer" | "bets">): number | undefined => betOrder(s).find((seat) => s.bets[seat] === null)

/** Why `amount` may not be bet by `seat` now, as the code of the refusal, or `null` when it may (pp. 4, 14, 18). The total rule gives way when it would leave no bet at all, which no mission of the box does. */
export function betRefusal(s: State, seat: number, amount: number): "BET_TOTAL" | "BET_FORBIDDEN" | "BET_COPY" | null {
  const order = betOrder(s)
  const place = order.indexOf(seat)
  const mission = missionOf(s)?.mission
  if (mission?.kind === "no-bet" && amount === mission.forbidden) return "BET_FORBIDDEN"
  if (mission?.kind === "no-copy" && place > 0 && s.bets[order[place - 1]!] === amount) return "BET_COPY"
  if (place === order.length - 1) {
    const others = s.bets.reduce<number>((sum, bet, other) => (other === seat ? sum : sum + (bet ?? 0)), 0)
    if (others + amount === tricksToPlay(s)) {
      const rest = allowedIgnoringTotal(s, seat)
      if (rest.some((bet) => others + bet !== tricksToPlay(s))) return "BET_TOTAL"
    }
  }
  return null
}

/** The bets the mission lets `seat` make, the total rule left out. */
function allowedIgnoringTotal(s: State, seat: number): number[] {
  const order = betOrder(s)
  const place = order.indexOf(seat)
  const mission = missionOf(s)?.mission
  return Array.from({ length: tricksToPlay(s) + 1 }, (_, bet) => bet).filter(
    (bet) => !(mission?.kind === "no-bet" && bet === mission.forbidden) && !(mission?.kind === "no-copy" && place > 0 && s.bets[order[place - 1]!] === bet),
  )
}

/** The bets `seat` may make now: from 0 to the tricks of the round, but what the mission and the total rule forbid. */
export const allowedBets = (s: State, seat: number): number[] => Array.from({ length: tricksToPlay(s) + 1 }, (_, bet) => bet).filter((bet) => betRefusal(s, seat, bet) === null)

// --- The trick

/** How strong a card played is: its value (the Joker's is the one its player gave it), turned round by Reversed, where 1 is the strongest (p. 17, reading "The Joker under Reversed"). */
export function strengthOf(s: Pick<State, "ids" | "mission">, play: Pick<Play, "card" | "value">): number {
  const value = printedOf(s, play.card) ?? play.value ?? 0
  return isKind(s, "reversed") ? -value : value
}

/**
 * The rules of a trick for the kit's `trickWinner`: one suit for every card, the strength as its rank, the highest wins (p. 5). A numbered card wins a tie with the Joker, whichever came first (reading "A
 * Joker that equals a numbered card"): the kit keeps the first card of a tie, so `beats` says it when the numbered card comes second.
 */
function rulesOf(s: Pick<State, "ids" | "mission">): TrickRules<Play> {
  return {
    suitOf: () => "number",
    rankOf: (play) => strengthOf(s, play),
    beats: (play, winning) => (strengthOf(s, play) === strengthOf(s, winning) && !isJoker(s, play.card) && isJoker(s, winning.card) ? true : undefined),
  }
}

/** The play that wins `trick`. */
export function winnerOf(s: Pick<State, "ids" | "mission">, trick: readonly Play[]): Play {
  return trickWinner(
    trick.map((play) => ({ playerId: String(play.seat), card: play })),
    rulesOf(s),
  ).card
}

/** Who leads the trick going on, or the next one: its first card's player, else the winner of the last trick, else the dealer (p. 5). */
export function leaderOf(s: State): number {
  const first = s.trick[0]
  if (first !== undefined) return first.seat
  const last = s.taken.at(-1)
  return last === undefined ? s.dealer : winnerOf(s, last).seat
}

/** Who plays the next card of the trick going on, one player after the other; `undefined` once everybody has, or in the Together mission. */
export const nextToPlayOf = (s: State): number | undefined => (isKind(s, "together") ? undefined : orderFrom(s, leaderOf(s))[s.trick.length])

/**
 * The cards of a seat's hand that may be played: any, but with Highest or lowest, where the numbered cards are the highest and the lowest of them, and the Joker may always be played (p. 19, reading "The
 * Joker under Highest or lowest").
 */
export function playableOf(s: State, seat: number): number[] {
  const hand = s.hands[seat]!
  if (!isKind(s, "high-low")) return [...hand]
  const numbered = hand.filter((card) => !isJoker(s, card))
  const values = numbered.map((card) => printedOf(s, card)!)
  const [low, high] = [Math.min(...values), Math.max(...values)]
  return hand.filter((card) => isJoker(s, card) || printedOf(s, card) === low || printedOf(s, card) === high)
}

/** The tricks each seat has won this round, by seat. */
export function tricksOf(s: State): number[] {
  const counts = s.seats.map(() => 0)
  for (const trick of s.taken) {
    const { seat } = winnerOf(s, trick)
    counts[seat] = counts[seat]! + 1
  }
  return counts
}

/** Whether a trick holds a hot number of the round: a number printed on a numbered card, never the Joker's value (p. 19, reading "The Joker under Hot numbers"). */
export function isHot(s: State, trick: readonly Play[]): boolean {
  const mission = missionOf(s)?.mission
  if (mission?.kind !== "hot") return false
  return trick.some((play) => {
    const number = printedOf(s, play.card)
    return number !== null && mission.numbers.includes(number)
  })
}

// --- Scores

/** The Pilis of each seat: the sum of what each round gave (p. 5). */
export const totalsOf = (s: Pick<State, "seats" | "sheet">): number[] =>
  sumRounds(
    s.sheet.map((row: Row) => row.pilis),
    s.seats.length,
  )

/** The game is over: the round is scored and a player has the Pilis that end it or more (p. 5). */
export const isOver = (s: State): boolean => s.stage === "scored" && totalsOf(s).some((total) => total >= limitOf(s))

/** The winners of a finished game, in seat order: the fewest Pilis, shared on a tie (reading "A tie for the fewest Pilis"); nobody while it goes on. */
export const winnersOf = (s: State): string[] => (isOver(s) ? leaders(totalsOf(s), "low").map((seat) => playerAt(s.seats, seat)) : [])

/** The seat that deals the next round: the next one clockwise (p. 4). */
export const nextDealerOf = (s: Pick<State, "seats" | "dealer">): number => (s.dealer + 1) % s.seats.length

// --- Who the game waits for

/**
 * Who the game waits for, in seat order: the player who bets, nobody while the hands of Three seconds and Blind are being dealt; every player who has not chosen in a simultaneous step; the player of the turn (everybody who has not chosen with Together); the winner who picks a
 * player to swap with; between two rounds the next dealer when no clock runs; nobody once the game is over. Public: who has chosen is seen at the table, never what.
 */
export function waitingFor(s: State): string[] {
  switch (s.stage) {
    case "bet": {
      const seat = nextBettorOf(s)
      return seat === undefined || s.dealClock ? [] : [playerAt(s.seats, seat)]
    }
    case "pass":
      return pendingSubmissions(s.passes, s.seats)
    case "partner":
      return pendingSubmissions(s.partners, s.seats)
    case "play": {
      if (isKind(s, "together")) return pendingSubmissions(s.together, s.seats)
      const seat = nextToPlayOf(s)
      return seat === undefined ? [] : [playerAt(s.seats, seat)]
    }
    case "pick":
      return [playerAt(s.seats, leaderOf(s))]
    case "give":
      return pendingSubmissions(s.gives, s.seats)
    case "scored":
      return isOver(s) || s.break ? [] : [playerAt(s.seats, nextDealerOf(s))]
  }
}

/** How far the game has come, from 0 to 100: the most Pilis of a player over the 6 that end it. It may go down, when Pilis are given back. */
export function progress(s: State): number {
  const most = Math.max(0, ...totalsOf(s))
  return Math.min(100, Math.floor((100 * most) / limitOf(s)))
}
