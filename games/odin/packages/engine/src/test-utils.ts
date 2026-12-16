import { type PlayerInfo, type Rng, createRng, keyOfId, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { CARDS, CATALOGUE, type CardKey, type ColorKey, type ExpansionKey, GOAT, HAND_SIZE, SPECIAL_POINTS, THOR, chosenSpecials } from "./catalogue"
import { GAME } from "./game"
import { isSet, legalPlays, readingOrder } from "./sets"
import { setupGame } from "./setup"
import type { Action, OdinLogEntry, OdinStep, State } from "./types"
import { playerView } from "./view"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are never written again here (the one exception is the model of the
 * booklet in `simulation.test.ts`, written a second time on purpose, to be compared with the engine). Cards are named by short names (`r3` is the red 3) and found by
 * them in the state, because a test never knows which id a card holds.
 */

// --- Names of cards

/** The letter of each colour in a short name: k for black, b for blue, g green, o orange, p pink, r red. */
const LETTERS: Record<string, ColorKey> = { k: "black", b: "blue", g: "green", o: "orange", p: "pink", r: "red" }

/** The short names of the cards of the expansions: Thor's Hammer and the Grumpy Goat. */
const SPECIAL_NAMES: Record<string, CardKey> = { thor: THOR, goat: GOAT }

/** The key of a card by its short name: `r3` is `card-red-3`, `k9` is `card-black-9`, `thor` and `goat` the cards of the expansions. */
export function c(short: string): CardKey {
  const special = SPECIAL_NAMES[short]
  if (special !== undefined) return special
  const color = LETTERS[short[0] ?? ""]
  const key = `card-${color}-${short.slice(1)}`
  if (color === undefined || !CATALOGUE.includes(key as CardKey)) throw new Error(`"${short}" names no card`)
  return key as CardKey
}

/** The keys of the cards a list of short names names, in that order: `cards("r3 b5")`. */
export function cards(shorts: string): CardKey[] {
  return shorts.split(" ").filter(Boolean).map(c)
}

/** The short name of a card: `card-red-3` is `r3`. */
export function short(key: CardKey): string {
  const { color, number } = CARDS[key]
  if (color === null) return Object.keys(SPECIAL_NAMES).find((name) => SPECIAL_NAMES[name] === key)!
  return `${Object.keys(LETTERS).find((letter) => LETTERS[letter] === color)}${number}`
}

/** The short names of the cards that hold `ids`, in that order, joined by spaces: what a test reads a hand or the middle as. */
export function shorts(state: State, ids: readonly number[]): string {
  return ids.map((id) => short(keyOfId(state.ids, CATALOGUE, id))).join(" ")
}

/** The id the card of `key` holds in `state`. */
export function idOf(state: State, key: CardKey): number {
  return state.ids[CATALOGUE.indexOf(key)]!
}

/** The ids of the cards a list of short names names, in that order. */
export function idsOf(state: State, names: string): number[] {
  return cards(names).map((key) => idOf(state, key))
}

// --- Setting up

/**
 * The seed of the `i`th game of a test. The deal uses the LOW 32 bits of a seed and the ids of the cards the HIGH bits (`sideSeed`), so two games only differ in both
 * when their seeds differ in both: this one moves the two halves.
 */
export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ana", "bob", "cleo", "dan", "eva", "fay"] as const

/** The first `n` players of the tests, in seat order. */
export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

/** A real game, set up and dealt: the first player leads. */
export function newState(n: number, seed: number = seedOf(0)): State {
  return setupGame({ players: players(n), seed })
}

/** The seat of a player of the table (a test that names somebody who is not at the table must not get a `-1`). */
export function seatIn(state: State, playerId: string): number {
  const seat = seatOf(state.seats, playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

/** The cards a player holds, by short names, in the order of the hand. */
export function handOf(state: State, playerId: string): string {
  return shorts(state, state.hands[seatIn(state, playerId)]!)
}

/** Who the game waits for. */
export function waiting(state: State): string[] {
  return [...GAME.waitingFor!(state)]
}

export function viewOf(state: State, viewer: string | null) {
  return playerView(state, viewer)
}

// --- Rigging a table

export type Layout = {
  /** A number of players, or their ids. 3 when missing. */
  players?: number | readonly string[]
  /** The hands, by the short names of their cards (`"r3 b5"`). A player who is not named holds `size` cards that nobody named, in the order of the catalogue. */
  hands?: Record<string, string>
  /** How many cards a player who is not named holds. 3 when missing. */
  size?: number
  /** The set in the middle, by short names; empty when missing (a round starts). It is kept highest number first, as the engine keeps it. */
  middle?: string
  /** Whose turn it is. The first player when missing. Between two deals (a named hand is empty), who deals the next one. */
  turn?: string
  /** Who started the deal. The player whose turn it is when missing. */
  starter?: string
  /** The passes in a row since the set in the middle was placed. 0 when missing. */
  passes?: number
  /** The cards discarded this deal, by short names. */
  discard?: string
  /** The points of the finished deals, `scores[deal][seat]`. None when missing. */
  scores?: number[][]
  /** At two players, the colours out of the game. Orange and pink when missing. */
  out?: readonly ColorKey[]
  /** The expansions the table chose: their cards are in play. None when missing. */
  extensions?: readonly ExpansionKey[]
  seed?: number
}

/**
 * A table the test rigged: the cards it names are where it says (the ids are the ones of a real game of that seed), every other card in play is set aside. Nothing is
 * dealt: the state is exactly the one described.
 */
export function layout(spec: Layout = {}): State {
  const seated = typeof spec.players === "number" ? PLAYER_IDS.slice(0, spec.players) : (spec.players ?? PLAYER_IDS.slice(0, 3))
  const options = Object.fromEntries((spec.extensions ?? []).map((key) => [key, true]))
  const base = setupGame({ players: seated.map((id) => ({ id, nickname: id.toUpperCase() })), options, seed: spec.seed ?? seedOf(0) })
  const out = seated.length === 2 ? (spec.out ?? ["orange", "pink"]) : []
  const chosen = new Set(base.aside.concat(...base.hands).map((id) => CATALOGUE[base.ids.indexOf(id)]!))
  const inPlay = CATALOGUE.filter((key) => (CARDS[key].color === null ? chosen.has(key) : !out.includes(CARDS[key].color!)))
  const taken = new Set<CardKey>()
  const take = (names: string): number[] =>
    cards(names).map((key) => {
      if (!inPlay.includes(key)) throw new Error(`${key} is out of the game`)
      if (taken.has(key)) throw new Error(`${key} is named twice`)
      taken.add(key)
      return base.ids[CATALOGUE.indexOf(key)]!
    })
  const seat = (player: string): number => {
    const found = seatOf(seated, player)
    if (found < 0) throw new Error(`${player} is not at the table`)
    return found
  }
  // what a test names first, so that what it does not name is filled from what is left
  const named = seated.map((id) => (spec.hands?.[id] === undefined ? undefined : take(spec.hands[id]!)))
  const middle = take(spec.middle ?? "")
  const discard = take(spec.discard ?? "")
  const rest = () => inPlay.filter((key) => !taken.has(key))
  const hands = named.map((hand) => {
    if (hand !== undefined) return hand
    return take(rest().slice(0, spec.size ?? 3).map(short).join(" "))
  })
  const turn = seat(spec.turn ?? seated[0]!)
  const keyAt = (id: number) => CATALOGUE[base.ids.indexOf(id)]!
  const sorted = readingOrder(middle.map(keyAt)).map((key) => base.ids[CATALOGUE.indexOf(key)]!)
  return {
    ...base,
    starter: seat(spec.starter ?? seated[turn]!),
    turn,
    hands,
    middle: sorted,
    passes: spec.passes ?? 0,
    discard,
    aside: rest().map((key) => base.ids[CATALOGUE.indexOf(key)]!),
    scores: (spec.scores ?? []).map((row) => [...row]),
  }
}

// --- Playing

/** The player plays the cards named by short names, and takes back the card named by `pick` when they name one. */
export function playStep(state: State, playerId: string, names: string, pick?: string): OdinStep {
  return step(state, { type: "play", playerId, cards: idsOf(state, names), ...(pick === undefined ? {} : { pick: idOf(state, c(pick)) }) })
}

export function playCards(state: State, playerId: string, names: string, pick?: string): State {
  return playStep(state, playerId, names, pick).state
}

export const passTurn = (state: State, playerId: string): State => step(state, { type: "pass", playerId }).state

/** The kinds of the events of a step, in order. */
export function kinds(result: { events: readonly OdinLogEntry[] }): string[] {
  return result.events.map(({ event }) => event.kind)
}

/** What a test expects an action to be refused with. A thing that throws without a code is a bug, and is thrown again. */
export function refusal(run: () => unknown): string {
  try {
    run()
  } catch (error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === "string") return code
    throw error
  }
  throw new Error("The action was accepted")
}

// --- Invariants

/** The totals of the points of each seat, written again here: the sums of the finished deals. */
export function totals(state: State): number[] {
  return state.seats.map((_, seat) => state.scores.reduce((sum, deal) => sum + deal[seat]!, 0))
}

/**
 * What must hold for any state of the game, in a deal or between two. Gives what does not, one sentence each: `[]` is a sound state. The tests call it after every
 * move. `rigged`: the state was made by `layout`, whose hands are as short as the test says and whose other cards are all set aside, so the count of the cards set
 * aside is not the deal's.
 */
export function problems(state: State, options: { rigged?: boolean } = {}): string[] {
  const found: string[] = []
  const n = state.seats.length
  const keyOf = (id: number) => keyOfId(state.ids, CATALOGUE, id)

  // every card in play is in exactly one place, and the cards in play are four colours at two players, the six otherwise, with the card of each expansion chosen
  const size = CATALOGUE.length
  if (state.ids.length !== size || new Set(state.ids).size !== size) found.push(`the ids are not ${size} different numbers`)
  const placed = [...state.hands.flat(), ...state.middle, ...state.discard, ...state.aside]
  if (new Set(placed).size !== placed.length) found.push("a card is in two places")
  if (placed.some((id) => !state.ids.includes(id))) found.push("a card that is not one of the catalogue is in play")
  const colors = new Set(placed.map((id) => CARDS[keyOf(id)].color).filter((color) => color !== null))
  if (colors.size !== (n === 2 ? 4 : 6)) found.push(`${colors.size} colours are in play at ${n} players`)
  const specials = placed.map(keyOf).filter((key) => CARDS[key].color === null)
  const chosen = chosenSpecials(state.options)
  if (specials.length !== chosen.length || chosen.some((key) => !specials.includes(key))) found.push(`the cards of the expansions in play are not the ones chosen`)
  if (placed.length !== colors.size * 9 + chosen.length) found.push(`${placed.length} cards are in play for ${colors.size} colours and ${chosen.length} expansions`)

  // one entry per seat
  if (state.hands.length !== n) found.push(`${state.hands.length} hands for ${n} seats`)
  if (n < 2 || n > 6) found.push(`${n} seats are not a table of 2 to 6`)
  for (const [name, seat] of Object.entries({ turn: state.turn, starter: state.starter })) if (!Number.isInteger(seat) || seat < 0 || seat >= n) found.push(`the ${name} is not a seat`)
  for (const [deal, row] of state.scores.entries()) {
    if (row.length !== n || row.some((points) => !Number.isInteger(points) || points < 0 || points > HAND_SIZE + (SPECIAL_POINTS - 1) * chosen.length)) found.push(`the points of deal ${deal + 1} are not a count of cards for each seat`)
    if (row.filter((points) => points === 0).length !== 1) found.push(`deal ${deal + 1} has not one player who emptied their hand`)
  }

  // the set in the middle is a set, kept highest number first
  const middle = state.middle.map(keyOf)
  const numbers = middle.map((key) => CARDS[key].number)
  if (middle.length > 0 && !isSet(middle)) found.push("the middle is not a set")
  if (numbers.some((number, i) => i > 0 && number > numbers[i - 1]!)) found.push("the middle is not kept highest number first")

  const empty = state.hands.filter((hand) => hand.length === 0).length
  const over = totals(state).some((total) => total >= 15)
  if (empty > 1) found.push(`${empty} hands are empty: a deal ends with the first`)
  if (empty === 0) {
    // in a deal: every hand holds one to nine cards, the passes are fewer than the players but one, and nobody has reached 15
    if (state.hands.some((hand) => hand.length > HAND_SIZE)) found.push("a hand holds more than nine cards")
    if (!Number.isInteger(state.passes) || state.passes < 0 || state.passes > n - 2) found.push(`${state.passes} passes in a row at ${n} players`)
    if (state.middle.length === 0 && state.passes !== 0) found.push("passes are counted with no set in the middle")
    if (over) found.push("a deal is played while a total has reached 15")
    const setAside = colors.size * 9 + chosen.length - HAND_SIZE * n
    if (!options.rigged && state.aside.length !== setAside) found.push(`${state.aside.length} cards are set aside, ${setAside} expected`)
  } else {
    // between two deals: the next starter is the left of the last one
    if (state.turn !== (state.starter + 1) % n) found.push("the next deal is not dealt by the left of the last starter")
    if (state.scores.length === 0) found.push("a deal ended and no points were written")
    else if (state.scores.at(-1)![state.hands.findIndex((hand) => hand.length === 0)] !== 0) found.push("the player who emptied their hand scored points")
  }
  return found
}

// --- Random play

/** A legal move for the player the game waits for: the choices are the ones a table makes, at random (a pass now and then even when a play is there). */
export function randomAction(state: State, rng: Rng): Action {
  const [playerId] = waiting(state)
  if (playerId === undefined) throw new Error("The game waits for nobody")
  const hand = state.hands[state.turn]!
  const keys = hand.map((id) => keyOfId(state.ids, CATALOGUE, id))
  const plays = legalPlays(
    keys,
    state.middle.map((id) => keyOfId(state.ids, CATALOGUE, id)),
  )
  if (state.middle.length > 0 && (plays.length === 0 || rng() < 0.25)) return { type: "pass", playerId }
  const chosen = plays[Math.floor(rng() * plays.length)]!.map((index) => hand[index]!)
  const pick = state.middle.length === 0 || chosen.length === hand.length ? undefined : state.middle[Math.floor(rng() * state.middle.length)]
  return { type: "play", playerId, cards: chosen, ...(pick === undefined ? {} : { pick }) }
}

/** Plays at random, for the player the game waits for, until `stop` says so. Gives every state met, the first one included. */
export function playRandomly(state: State, seed: number, stop: (state: State) => boolean = () => false, maxMoves = 20_000): State[] {
  const rng = createRng(seed)
  const seen = [state]
  let current = state
  for (let i = 0; i < maxMoves && waiting(current).length > 0 && !stop(current); i++) {
    current = step(current, randomAction(current, rng)).state
    seen.push(current)
  }
  return seen
}
