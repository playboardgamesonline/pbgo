import { type StepContext, allSubmitted, closeStep, faceOfId, keyOfId, leaders, openStep, pendingSubmissions, playOrder, playerAt, seatOf, sumRounds } from "@pbgo/engine-kit"
import { CARDS, CATALOGUE, type CardKey, type CardType, type Suit } from "./catalogue"
import { ROUNDS, bidPoints, cardsFor } from "./scoring"
import { type Played, bonusOfTrick, capturesOf, leadOf, playable, winnerIndex } from "./trick"
import type { Face, Play, Row, SkullKingEvent, Stage, State } from "./types"

/**
 * The machinery every rule is written with: one step of the game is `open` (a private copy of the state), a few mutations, then `close` (the new state and what happened). Nothing mutates the state that
 * came in, and nothing draws from `Math.random`. The step, the seats and the faces are the kit's (`openStep`, `playerAt`, `faceOfId`…): this file adds only what is Skull King's, and works out from the state
 * what it does not store (the stage, who leads and who plays, the lead suit, the tricks of each player, the totals).
 */

/** What a step works on. `s` is a copy of the state: mutate it freely, the state that came in is never touched. `rng` shuffles, `idsRng` issues the ids of a deal; `events` is what happened so far. */
export type Ctx = StepContext<State, SkullKingEvent, "rng" | "idsRng">

/** A step starts here: a copy of the state to mutate, with both streams picked up where the last step left them. */
export const open = (state: State): Ctx => openStep<State, SkullKingEvent, "rng" | "idsRng">(state, ["rng", "idsRng"])

/** A step ends here: the streams are saved back into the state, which comes out with what happened. */
export const close = (ctx: Ctx) => closeStep(ctx)

// --- Cards

/** The face of the card that holds `id`. An id nobody holds is a bug of the engine: no player can name a card that is not in their hand. */
export const keyOf = (s: Pick<State, "ids">, id: number): CardKey => keyOfId(s.ids, CATALOGUE, id)

/** What the card that holds `id` is, for the rules. */
export const typeOf = (s: Pick<State, "ids">, id: number): CardType => CARDS[keyOf(s, id)]

/** The card that holds `id`, as a view shows it. */
export const faceOf = (s: Pick<State, "ids">, id: number): Face => faceOfId(s.ids, CATALOGUE, id)

/** A card played, as the rules of a trick read it: what it is, and what the Tigress was declared as. */
export const playedOf = (s: Pick<State, "ids">, play: Play): Played => (play.as === undefined ? { type: typeOf(s, play.card) } : { type: typeOf(s, play.card), as: play.as })

// --- The table

/** Graybeard's ghost plays a third hand at a table of two (p. 15). */
export const hasGhost = (s: Pick<State, "seats">): boolean => s.seats.length === 2

/** The hands a round deals: one for each player (p. 5), and Graybeard's ghost's at two players (p. 15). */
export const handCount = (s: Pick<State, "seats">): number => s.seats.length + (hasGhost(s) ? 1 : 0)

/** The cards dealt to each hand this round (pp. 4–5). */
export const cardsOf = (s: Pick<State, "seats" | "round">): number => cardsFor(s.round, handCount(s))

/** The seat on the dealer's left: they lead the first trick of the round (p. 7), and they deal the next round (p. 11). */
export const firstLeaderOf = (s: Pick<State, "seats" | "dealer">): number => (s.dealer + 1) % s.seats.length

/** The round going on has been scored: the table is between two rounds, or the game is over. */
export const isScored = (s: Pick<State, "sheet" | "round">): boolean => s.sheet.length === s.round

// --- Scores

/** The round points of each seat in `row`, the round `index + 1` of the sheet: the bid points and the bonus scored (pp. 12–14). */
export function rowPoints(s: Pick<State, "seats">, row: Row, index: number): number[] {
  const cards = cardsFor(index + 1, handCount(s))
  return row.bids.map((bid, seat) => bidPoints(bid, row.tricks[seat]!, cards) + row.bonus[seat]!)
}

/** The running total of each seat: the sum of its round points (p. 14). */
export function totalsOf(s: Pick<State, "seats" | "sheet">): number[] {
  return sumRounds(
    s.sheet.map((row, index) => rowPoints(s, row, index)),
    s.seats.length,
  )
}

/** The rounds the game of this table has before a tie is played off: its own when it has them, else the ten of the rules. */
export const roundsOf = (s: Pick<State, "goal">): number => s.goal ?? ROUNDS

/** The game is over: the last round is scored, or an extra one, and one player alone has the highest total (p. 11, reading 4). */
export function isOver(s: State): boolean {
  return isScored(s) && s.sheet.length >= roundsOf(s) && leaders(totalsOf(s), "high").length === 1
}

/** After the tenth round or an extra one, the players who share the highest total, in seat order: another round is played (p. 11, reading 4). None before the tenth round or when one player leads alone. */
export function tiedOf(s: State): string[] {
  if (!isScored(s) || s.sheet.length < roundsOf(s)) return []
  const top = leaders(totalsOf(s), "high")
  return top.length > 1 ? top.map((seat) => playerAt(s.seats, seat)) : []
}

/** The winners of a finished game, in seat order: the highest total; nobody while it goes on. */
export function winnersOf(s: State): string[] {
  return isOver(s) ? leaders(totalsOf(s), "high").map((seat) => playerAt(s.seats, seat)) : []
}

/** Where the game stands: the bids open until the last one is in, then the tricks, then between two rounds once the round is scored, or over. */
export function stageOf(s: State): Stage {
  if (isScored(s)) return isOver(s) ? "over" : "between"
  return allSubmitted(s.bids) ? "play" : "bid"
}

// --- The trick

/** The play that wins `trick` (pp. 8–11). */
export const winnerOf = (s: Pick<State, "ids">, trick: readonly Play[]): Play => trick[winnerIndex(trick.map((play) => playedOf(s, play)))]!

/** Who leads the trick going on, or the next one: its first card's player, else the winner of the last trick taken (p. 7), else the seat on the dealer's left (p. 7). */
export function leaderOf(s: State): number | null {
  const first = s.trick[0]
  if (first !== undefined) return first.seat
  const last = s.taken.at(-1)
  return last === undefined ? firstLeaderOf(s) : winnerOf(s, last).seat
}

/**
 * The order of a trick that `leader` leads (`null`: Graybeard's ghost): the leader, then each player in turn clockwise (p. 7). At two players the ghost plays second in a trick a player leads (the leader, the ghost,
 * the other player), and when he leads, the player who led the round's first trick plays second and the other third (p. 15).
 */
export function orderOf(s: State, leader: number | null): (number | null)[] {
  if (hasGhost(s)) {
    if (leader === null) {
      const first = firstLeaderOf(s)
      return [null, first, 1 - first]
    }
    return [leader, null, 1 - leader]
  }
  if (leader === null) throw new RangeError("Only Graybeard's ghost leads with no seat, at two players")
  return playOrder(s.seats, playerAt(s.seats, leader)).map((id) => seatOf(s.seats, id))
}

/** Who plays the next card of the trick going on; `undefined` once everybody has. */
export const nextToPlayOf = (s: State): number | null | undefined => orderOf(s, leaderOf(s))[s.trick.length]

/** The lead suit of the trick going on (pp. 4, 11). */
export const ledOf = (s: State): Suit | null => leadOf(s.trick.map((play) => playedOf(s, play)))

/** The cards of a seat's hand that may be played to the trick going on (pp. 7–8): the lead suit and the special cards when the hand holds the lead suit, any card otherwise. */
export const playableOf = (s: State, seat: number): number[] => playable(s.hands[seat]!, ledOf(s), (card) => typeOf(s, card))

/** The tricks Graybeard's ghost has taken this round: they count for nobody (reading 7). */
export const ghostTricksOf = (s: State): number => s.taken.filter((trick) => winnerOf(s, trick).seat === null).length

/** The tricks each seat has taken this round, by seat. */
export function tricksOf(s: State): number[] {
  const counts = s.seats.map(() => 0)
  for (const trick of s.taken) {
    const { seat } = winnerOf(s, trick)
    if (seat !== null) counts[seat] = counts[seat]! + 1
  }
  return counts
}

/** By seat, the cards of the tricks it took this round that earn a bonus (p. 13), in the order they were taken. */
export function capturedOf(s: State): number[][] {
  const captured = s.seats.map((): number[] => [])
  for (const trick of s.taken) {
    const { seat } = winnerOf(s, trick)
    if (seat === null) continue
    for (const index of capturesOf(trick.map((play) => playedOf(s, play)))) captured[seat]!.push(trick[index]!.card)
  }
  return captured
}

/** By seat, the bonus of the cards captured this round: scored only for a bid made exactly (p. 13). */
export function capturedBonusOf(s: State): number[] {
  const bonus = s.seats.map(() => 0)
  for (const trick of s.taken) {
    const { seat } = winnerOf(s, trick)
    if (seat !== null) bonus[seat] = bonus[seat]! + bonusOfTrick(trick.map((play) => playedOf(s, play)))
  }
  return bonus
}

// --- Who the game waits for

/**
 * Who the game waits for, in seat order: while the bids are open, every player who has not bid (p. 6); then the player of the turn; between two rounds the next dealer (p. 11); nobody once the game is
 * over. Public: who has bid is seen at the table, and the engine plays Graybeard's ghost itself.
 */
export function waitingFor(s: State): string[] {
  switch (stageOf(s)) {
    case "bid":
      return pendingSubmissions(s.bids, s.seats)
    case "play": {
      const seat = nextToPlayOf(s)
      return seat === null || seat === undefined ? [] : [playerAt(s.seats, seat)]
    }
    case "between":
      // the break between two rounds is ended by its clock; a round that ended with no clock is dealt by the next dealer
      return s.break ? [] : [playerAt(s.seats, firstLeaderOf(s))]
    case "over":
      return []
  }
}

/**
 * How far the game has come, from 0 to 100: the tricks played over the tricks of ten rounds (55, or 52 at eight players, p. 5). An extra round after a tie stays at 100, which the platform shows as 99 until
 * the end (`progressOf`).
 */
export function progress(s: State): number {
  const hands = handCount(s)
  let total = 0
  for (let round = 1; round <= roundsOf(s); round++) total += cardsFor(round, hands)
  let done = s.sheet.reduce((sum, _, index) => sum + cardsFor(index + 1, hands), 0)
  if (!isScored(s)) done += s.taken.length
  return Math.min(100, Math.floor((100 * done) / total))
}
