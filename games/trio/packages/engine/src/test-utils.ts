import { type PlayerInfo, type Rng, cardOf, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { CATALOGUE, type CardNumber, COPIES, dealOf } from "./catalogue"
import { GAME } from "./game"
import { goalReached, sortHand } from "./machine"
import { SPICY } from "./options"
import { setupGame } from "./setup"
import type { Action, End, State, TrioLogEntry, TrioStep } from "./types"
import { playerView } from "./view"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are never written again here (the one exception is the goal of a
 * finished game in `simulation.test.ts`, written a second time on purpose, from the numbers of the cards, to be compared with the engine's). Cards are named by
 * their number and found by it in the state, because a test never knows which id a card holds.
 */

// --- Setting up

/**
 * The seed of the `i`th game of a test. The deal uses the LOW 32 bits of a seed and the ids of the cards the HIGH bits (`sideSeed`), so two games only differ
 * in both when their seeds differ in both: this one moves the two halves.
 */
export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ana", "bob", "cleo", "dan", "eva", "finn"] as const

/** The first `n` players of the tests, in seat order. */
export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

/** A real game, set up and dealt, in the Simple mode unless `spicy`. */
export function newState(n: number, seed: number = seedOf(0), spicy = false): State {
  return setupGame({ players: players(n), seed, options: { [SPICY]: spicy } })
}

// --- Reading a state by numbers

/** The number of a card of the state. */
export function numberIn(state: State, id: number): CardNumber {
  const index = cardOf(state.ids, id)
  if (index < 0) throw new Error(`No card holds the id ${id}`)
  return CATALOGUE[index]!
}

/** The seat of a player of the table (`seatOf` of the kit, which a test that names somebody who is not at the table must not get a `-1` from). */
export function seatIn(state: State, playerId: string): number {
  const seat = seatOf(state.seats, playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

/** The numbers of a player's hand, lowest first. */
export function handNumbers(state: State, playerId: string): CardNumber[] {
  return state.hands[seatIn(state, playerId)]!.map((id) => numberIn(state, id))
}

/** The numbers lying face down in the middle, by place; `null` where no card lies face down. */
export function middleNumbers(state: State): (CardNumber | null)[] {
  return state.middle.map((id) => (id === null ? null : numberIn(state, id)))
}

/** The numbers of the cards on show, in the order revealed. */
export function shownNumbers(state: State): CardNumber[] {
  return state.shown.map((shown) => numberIn(state, shown.card))
}

/** The numbers of the trios a player has won, in the order won. */
export function trioNumbersOf(state: State, playerId: string): CardNumber[] {
  const won = state.won[seatIn(state, playerId)]!
  return won.filter((_, i) => i % COPIES === 0).map((id) => numberIn(state, id))
}

/** Who the game waits for. */
export function waiting(state: State): string[] {
  return [...GAME.waitingFor!(state)]
}

/** The player whose turn it is. */
export function turnOf(state: State): string {
  return state.seats[state.turn]!
}

export function viewOf(state: State, viewer: string | null) {
  return playerView(state, viewer)
}

// --- Rigging a table

export type Layout = {
  /** A number of players, or their ids. 3 when missing. */
  players?: number | readonly string[]
  /** Whose turn it is. The first player when missing. */
  turn?: string
  /** The hands, by the numbers they hold (sorted by the layout). A player who is not named holds no card. */
  hands?: Record<string, readonly CardNumber[]>
  /** The middle, place by place: the number lying face down there, or `null` for a place whose card was won. Empty when missing. */
  middle?: readonly (CardNumber | null)[]
  /** The trios each player has won, by their numbers, in the order won. */
  won?: Record<string, readonly CardNumber[]>
  /** The Spicy mode. */
  spicy?: boolean
  seed?: number
}

/**
 * A table the test rigged: the cards it names are where it says (the ids are the ones of a real game of that seed), and the cards of the box it does not name
 * are nowhere, so a rigged state is checked with `problems(state, { rigged: true })`. Nothing is dealt: the state is exactly the one described.
 */
export function layout(spec: Layout = {}): State {
  const seated = typeof spec.players === "number" ? PLAYER_IDS.slice(0, spec.players) : (spec.players ?? PLAYER_IDS.slice(0, 3))
  const base = setupGame({ players: seated.map((id) => ({ id, nickname: id.toUpperCase() })), seed: spec.seed ?? seedOf(0), options: { [SPICY]: spec.spicy ?? false } })
  const taken = new Set<number>()
  const take = (number: CardNumber): number => {
    const index = CATALOGUE.findIndex((card, i) => card === number && !taken.has(i))
    if (index < 0) throw new Error(`The box holds no more ${number}s`)
    taken.add(index)
    return base.ids[index]!
  }
  const won = seated.map((id) => (spec.won?.[id] ?? []).flatMap((number) => Array.from({ length: COPIES }, () => take(number))))
  const hands = seated.map((id) => sortHand(base, (spec.hands?.[id] ?? []).map(take)))
  const middle = (spec.middle ?? []).map((number) => (number === null ? null : take(number)))
  const turn = seatOf(seated, spec.turn ?? seated[0]!)
  if (turn < 0) throw new Error(`${spec.turn} is not at the table`)
  return { ...base, hands, middle, shown: [], won, turn }
}

// --- Playing

/** `by` reveals the card at a place of the middle. */
export function revealPlace(state: State, by: string, place: number): TrioStep {
  return step(state, { type: "reveal", playerId: by, place })
}

/** `by` reveals the lowest or the highest card of the hand of `target`. */
export function revealEnd(state: State, by: string, target: string, end: End): TrioStep {
  return step(state, { type: "reveal", playerId: by, target, end })
}

export function fromPlace(state: State, by: string, place: number): State {
  return revealPlace(state, by, place).state
}

export function fromHand(state: State, by: string, target: string, end: End): State {
  return revealEnd(state, by, target, end).state
}

/** The kinds of the events of a step, in order. */
export function kinds(result: { events: readonly TrioLogEntry[] }): string[] {
  return result.events.map(({ event }) => event.kind)
}

/** What a test expects an action to be refused with. */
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

/** The sources a card can be revealed from now, as the player of the turn finds the table (the cards of a turn that failed back in place): read from their view. */
export function legalSources(state: State): ({ place: number } | { target: string; end: End })[] {
  const view = playerView(state, turnOf(state))
  const places = view.middle.flatMap((slot, place) => (slot !== null && slot.face === null ? [{ place }] : []))
  const hands = view.players.flatMap((seat) => (seat.cards === 0 ? [] : (["lowest", "highest"] as const).map((end) => ({ target: seat.id, end }))))
  return [...places, ...hands]
}

/** A legal card to reveal for the player of the turn, at random: the choices a table makes. */
export function randomAction(state: State, rng: Rng): Action {
  const sources = legalSources(state)
  const source = sources[Math.floor(rng() * sources.length)]!
  return { type: "reveal", playerId: turnOf(state), ...source } as Action
}

// --- What a viewer must not see

/** Whether a JSON holds an id as a number (an opaque id is a number, looked for as one). */
export function holdsId(json: string, id: number): boolean {
  return new RegExp(`(?<![\\d.])${id}(?![\\d.])`).test(json)
}

/** The ids `viewer` may not see: every face-down card of the middle and every hand but their own (every hand for a spectator), until the game is over. */
export function hiddenFrom(state: State, viewer: string | null): number[] {
  if (GAME.isOver(state)) return []
  const hands = state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!))
  return [...state.middle.filter((id): id is number => id !== null), ...hands]
}

/**
 * What the views of a state show that their viewers must not see, one sentence each, for every seat, a spectator and a stranger: the id of a card they may not
 * see, the number of a face-down card of the middle, the hand of another player.
 */
export function viewLeaks(state: State): string[] {
  const found: string[] = []
  const over = GAME.isOver(state)
  for (const viewer of [...state.seats, null, "stranger"]) {
    const view = playerView(state, viewer)
    const json = JSON.stringify(view)
    for (const id of hiddenFrom(state, viewer === "stranger" ? null : viewer)) if (holdsId(json, id)) found.push(`${viewer} sees the id ${id}`)
    if (!over && view.middle.some((slot) => slot !== null && slot.face !== null && !view.shown.some((shown) => shown.card.id === slot.face!.id))) found.push(`${viewer} sees a face-down card of the middle`)
    if (!over && view.players.some((seat) => seat.id !== viewer && seat.hand !== null)) found.push(`${viewer} sees another player's hand`)
  }
  return found
}

// --- Invariants

/** Whether a list of ids is sorted as a hand is: by number, then by id. */
function sorted(state: State, hand: readonly number[]): boolean {
  return hand.every((id, i) => i === 0 || numberIn(state, hand[i - 1]!) < numberIn(state, id) || (numberIn(state, hand[i - 1]!) === numberIn(state, id) && hand[i - 1]! < id))
}

/**
 * What must hold for any state of the game. Gives what does not, one sentence each: `[]` is a sound state. The tests call it after every move. `rigged`: the
 * state was made by `layout`, so the cards it does not name are nowhere and the sizes of the deal are not kept.
 */
export function problems(state: State, options: { rigged?: boolean } = {}): string[] {
  const found: string[] = []
  const n = state.seats.length
  const { ids } = state
  const rigged = options.rigged ?? false

  // every card is in exactly one place
  const placed = [...state.hands.flat(), ...state.middle.filter((id): id is number => id !== null), ...state.shown.map((shown) => shown.card), ...state.won.flat()]
  if (ids.length !== CATALOGUE.length || new Set(ids).size !== ids.length) found.push("the ids are not 36 different numbers")
  if (new Set(placed).size !== placed.length) found.push("a card is in two places")
  if (placed.some((id) => !ids.includes(id))) found.push("a card that is not one of the 36 is in play")
  if (!rigged && placed.length !== ids.length) found.push(`the cards are not each in one place (${placed.length} placed of ${ids.length})`)

  // the table
  if (n < 3 || n > 6) found.push(`${n} seats are not a table of 3 to 6`)
  if (state.hands.length !== n || state.won.length !== n) found.push("the hands or the trios won are not one per seat")
  if (!Number.isInteger(state.turn) || state.turn < 0 || state.turn >= n) found.push("the turn is not a seat")
  if (typeof state.options[SPICY] !== "boolean") found.push("the mode is not resolved")
  if (!rigged && n >= 3 && n <= 6) {
    const deal = dealOf(n)
    if (state.middle.length !== deal.middle) found.push(`the middle has ${state.middle.length} places for ${deal.middle}`)
    state.hands.forEach((hand, seat) => {
      if (hand.length > deal.hand) found.push(`${state.seats[seat]} holds ${hand.length} cards, more than were dealt`)
    })
  }

  // the hands are sorted, for the whole game
  state.hands.forEach((hand, seat) => {
    if (hand.every((id) => ids.includes(id)) && !sorted(state, hand)) found.push(`the hand of ${state.seats[seat]} is not sorted`)
  })

  // the cards on show: a turn in progress (one or two of one number), or a turn that failed (its last card another number)
  const shownIds = state.shown.map((shown) => shown.card).filter((id) => ids.includes(id))
  if (shownIds.length === state.shown.length) {
    const numbers = shownIds.map((id) => numberIn(state, id))
    const head = numbers.slice(0, -1)
    const last = numbers.at(-1)
    if (numbers.length > 3) found.push(`${numbers.length} cards are on show`)
    const inProgress = numbers.every((number) => number === numbers[0]) && numbers.length < 3
    const failedTurn = numbers.length >= 2 && head.every((number) => number === head[0]) && last !== head[0]
    if (!inProgress && !failedTurn) found.push(`the cards on show (${numbers.join(", ")}) are neither a turn in progress nor a turn that failed`)
  }
  state.shown.forEach((shown, i) => {
    if ("place" in shown) {
      if (!Number.isInteger(shown.place) || shown.place < 0 || shown.place >= state.middle.length) found.push("a card on show comes from no place of the middle")
      else if (state.middle[shown.place] !== null) found.push("a card on show has a card lying face down in its place")
      if (state.shown.some((other, j) => j !== i && "place" in other && other.place === shown.place)) found.push("two cards on show come from one place")
    } else {
      const hand = state.hands[shown.seat]
      if (hand === undefined) found.push("a card on show comes from no hand")
      else if (ids.includes(shown.card) && hand.every((id) => ids.includes(id))) {
        const outside = shown.end === "lowest" ? sorted(state, [shown.card, ...hand]) : sorted(state, [...hand, shown.card])
        if (!outside) found.push(`a card on show from the ${shown.end} end of ${state.seats[shown.seat]}'s hand is not beyond that end`)
      }
    }
  })

  // the trios won: three cards of one number each
  state.won.forEach((won, seat) => {
    if (won.length % COPIES !== 0) found.push(`${state.seats[seat]} holds ${won.length} cards in trios`)
    for (let i = 0; i + COPIES <= won.length; i += COPIES) {
      const trio = won.slice(i, i + COPIES).filter((id) => ids.includes(id))
      if (trio.length === COPIES && new Set(trio.map((id) => numberIn(state, id))).size !== 1) found.push(`a trio of ${state.seats[seat]} is not three cards of one number`)
    }
  })

  // the end: one seat at most reaches its goal, the player of the turn, and nothing is on show then
  const reached = state.seats.map((_, seat) => goalReached(state, seat)).filter((goal) => goal !== null)
  if (reached.length > 1) found.push("two players have reached their goal")
  if (reached.length === 1 && goalReached(state, state.turn) === null) found.push("the winner is not the player of the last turn")
  if (reached.length === 1 && state.shown.length > 0) found.push("cards are on show in a game that is over")
  return found
}
