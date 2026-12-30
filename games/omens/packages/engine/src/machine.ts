import { type StepContext, closeStep, faceOfId, keyOfId, openStep, pendingSubmissions, playerAt } from "@pbgo/engine-kit"
import { CATALOGUE, type CardKey, type Colour, hasColour, isAbsolute, valueOf } from "./catalogue"
import type { Face, InPlay, OmensEvent, State } from "./types"

/** The machinery every rule is written with, and what the state does not store: who owns a card, who may be picked, which cards may be played, how a bout ends. */

export type Ctx = StepContext<State, OmensEvent, "rng" | "idsRng">

export const open = (state: State): Ctx => openStep<State, OmensEvent, "rng" | "idsRng">(state, ["rng", "idsRng"])
export const close = (ctx: Ctx) => closeStep(ctx)

/** The rounds a team wins the game with. */
export const ROUNDS_TO_WIN = 2

// --- Cards

export const keyOf = (s: Pick<State, "ids">, id: number): CardKey => keyOfId(s.ids, CATALOGUE, id)
export const faceOf = (s: Pick<State, "ids">, id: number): Face => faceOfId(s.ids, CATALOGUE, id)
export const worth = (s: Pick<State, "ids">, id: number): number => valueOf(keyOf(s, id))
export const sortHand = (s: Pick<State, "ids">, hand: readonly number[]): number[] => [...hand].sort((a, b) => worth(s, a) - worth(s, b))

// --- Seats

export const idOf = (s: Pick<State, "seats">, seat: number): string => playerAt(s.seats, seat)
export const leftOf = (s: Pick<State, "seats">, seat: number): number => (seat + 1) % s.seats.length
export const frontOf = (s: Pick<State, "table">, seat: number): InPlay | undefined => s.table.find((play) => play.seat === seat)

/** The other seats, clockwise from the one on the left of `seat`. */
export const othersOf = (s: Pick<State, "seats">, seat: number): number[] => s.seats.slice(1).map((_, i) => (seat + 1 + i) % s.seats.length)

/** The next seat with no card in front of it, clockwise from the one that starts the bout; `undefined` once everybody has one. */
export const nextSeat = (s: State): number | undefined => [s.starter, ...othersOf(s, s.starter)].find((seat) => !frontOf(s, seat))

// --- What may be chosen

const obeys = (s: State, card: number): boolean => s.law === null || (s.law === "lower" ? worth(s, card) < 15 : worth(s, card) > 15)

/** The cards of `held` that may be played: those the Law asks for, or any of them when none is. */
export function lawful(s: State, held: readonly number[]): number[] {
  const allowed = held.filter((card) => obeys(s, card))
  return allowed.length > 0 ? allowed : [...held]
}

/** The cards of the hand of `seat` they may choose in the step going on: empty when the game waits for nothing of their hand. */
export function choosable(s: State, seat: number): number[] {
  const { stage } = s
  const hand = s.hands[seat]!
  switch (stage.kind) {
    case "play":
      return stage.seat === seat
        ? lawful(
            s,
            hand.filter((card) => card !== stage.not),
          )
        : []
    case "betrayal-give":
      return stage.seat === seat
        ? lawful(
            s,
            hand.filter((card) => card !== stage.took),
          )
        : []
    case "secret-show":
      return stage.seat === seat ? [...hand] : []
    case "exchange":
      return stage.seat === seat || stage.with === seat ? [...hand] : []
    case "luck":
      return stage.seat === seat ? hand.filter((card) => keyOf(s, card) !== "fear") : []
    default:
      return []
  }
}

/** The seats that `seat` may pick in the step going on; for the step of playing a card, those in front of whom the Dream may be played besides their own. */
export function targetsOf(s: State, seat: number): number[] {
  const { stage } = s
  if (!("seat" in stage) || stage.seat !== seat) return []
  const others = othersOf(s, seat)
  switch (stage.kind) {
    case "play":
      // The Dream is offered on a player's own turn only: a card asked for by the Dream has its place already, and there is one Dream
      return stage.front === seat ? others.filter((other) => !frontOf(s, other)) : []
    case "jealousy":
    case "wrath":
    case "betrayal":
      return others.filter((other) => frontOf(s, other))
    case "secret":
    case "absolute":
      return others.filter((other) => s.hands[other]!.length > 0)
    default:
      return []
  }
}

// --- The end of a bout

export type Outcome = {
  winner: InPlay
  /** For each card in play that is discarded, by an effect or because it wins, the cards whose effect discards it. */
  gone: Map<number, number[]>
}

const highest = (s: State, plays: readonly InPlay[]): InPlay | undefined => plays.reduce<InPlay | undefined>((best, play) => (!best || worth(s, play.card) > worth(s, best.card) ? play : best), undefined)
const lowest = (s: State, plays: readonly InPlay[]): InPlay | undefined => plays.reduce<InPlay | undefined>((best, play) => (!best || worth(s, play.card) < worth(s, best.card) ? play : best), undefined)

/** Who wins the bout: the highest card; with the Mirror the lowest, whatever Sadness says; with Sadness the second highest. */
export function winnerOf(s: State): InPlay {
  const has = (key: CardKey) => s.table.some((play) => keyOf(s, play.card) === key)
  if (has("mirror")) return lowest(s, s.table)!
  const top = highest(s, s.table)!
  if (!has("sadness")) return top
  return highest(
    s,
    s.table.filter((play) => play !== top),
  )!
}

/** The cards that the effect of `play` discards at the end of the bout. Mischief counts as a card of every colour. */
function targets(s: State, play: InPlay): InPlay[] {
  const of = (colour: Colour) => s.table.filter((other) => hasColour(keyOf(s, other.card), colour))
  const one = (found: InPlay | undefined) => (found ? [found] : [])
  const self = (condition: boolean) => (condition ? [play] : [])
  switch (keyOf(s, play.card)) {
    case "life":
      return one(highest(s, of("green")))
    case "death":
      return one(lowest(s, of("green")))
    case "lie":
      return one(highest(s, of("yellow")))
    case "truth":
      return one(lowest(s, of("yellow")))
    case "day":
      return one(highest(s, of("red")))
    case "night":
      return one(lowest(s, of("red")))
    case "harmony":
      return one(lowest(s, s.table))
    case "winter":
      return of("yellow")
    case "love":
      return self(of("green").length > 1)
    case "friendship":
      return self(of("yellow").length > 0)
    case "calm":
      return self(of("red").length > 0)
    case "feast":
      return self(of("blue").length > 0)
    case "hope":
      return self(lowest(s, s.table) === play)
    case "riddle":
      return self(s.table.some((other) => isAbsolute(keyOf(s, other.card))))
    case "spring":
      return self(of("green").length === 1)
    case "summer":
      return self(of("yellow").length === 1)
    case "autumn":
      return self(of("red").length === 1)
    default:
      return []
  }
}

/** The end of the bout: every effect at once, on the cards as they lie. Fear leaves only by winning the bout. */
export function outcomeOf(s: State): Outcome {
  const winner = winnerOf(s)
  const gone = new Map<number, number[]>()
  for (const play of s.table) {
    for (const { card } of targets(s, play)) {
      if (keyOf(s, card) === "fear" && card !== winner.card) continue
      gone.set(card, [...(gone.get(card) ?? []), play.card])
    }
  }
  if (!gone.has(winner.card)) gone.set(winner.card, [])
  return { winner, gone }
}

/** The seat that wins the round, once a bout is over: a player with no card left, else, of the players with one card, the one whose card is the highest; `null` while everybody has more. */
export function roundWinnerOf(s: State): number | null {
  const empty = s.hands.findIndex((hand) => hand.length === 0)
  if (empty >= 0) return empty
  const last = s.hands.flatMap((hand, seat) => (hand.length === 1 ? [{ seat, card: hand[0]! }] : []))
  return highest(s, last)?.seat ?? null
}

// --- The game

/** The rounds won by each team. */
export function winsOf(s: Pick<State, "teams" | "sheet">): number[] {
  const wins = Array.from({ length: Math.max(...s.teams) + 1 }, () => 0)
  for (const { team } of s.sheet) wins[team] = wins[team]! + 1
  return wins
}

/** The rounds that win this game: those of the speed of the table, or the rulebook's. */
export const goalOf = (s: Pick<State, "goal">): number => s.goal ?? ROUNDS_TO_WIN

export const isOver = (s: State): boolean => winsOf(s).some((wins) => wins >= goalOf(s))

export function winnersOf(s: State): string[] {
  const team = winsOf(s).findIndex((wins) => wins >= goalOf(s))
  return team < 0 ? [] : s.seats.filter((_, seat) => s.teams[seat] === team)
}

/** The seat that starts the next round, and deals it when no clock does: the one that won the last. */
export const nextDealerOf = (s: Pick<State, "sheet">): number => s.sheet.at(-1)!.seat

export function waitingFor(s: State): string[] {
  const { stage } = s
  if (stage.kind === "scored") return isOver(s) || s.break ? [] : [idOf(s, nextDealerOf(s))]
  if (stage.kind === "exchange") return pendingSubmissions(stage.gives, s.seats)
  return [idOf(s, stage.seat)]
}

/** How far the game has come, from 0 to 100: the rounds of the leading team, and in the round how few cards the closest player has. */
export function progress(s: State): number {
  if (isOver(s)) return 100
  const rounds = Math.max(...winsOf(s)) / goalOf(s)
  if (s.stage.kind === "scored") return Math.floor(100 * rounds)
  const held = Math.min(...s.hands.map((hand, seat) => hand.length + (frontOf(s, seat) ? 1 : 0)))
  return Math.floor(100 * (rounds + Math.max(0, 5 - held) / 5 / goalOf(s)))
}
