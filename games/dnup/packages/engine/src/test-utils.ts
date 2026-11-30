import { type PlayerInfo, type Rng, cardOf, createRng, shuffle } from "@pbgo/engine-kit"
import { step } from "./actions"
import { CARDS, CATALOGUE, type CardKey, cardsInPlay } from "./catalogue"
import { GAME } from "./game"
import { targetOf } from "./options"
import { setupGame } from "./setup"
import type { Action, DnupLogEntry, PlayerView, State } from "./types"
import { playerView } from "./view"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are never written again here (the one exception is the model of
 * the rulebook in `simulation.test.ts`, written a second time on purpose, to be compared with the engine's).
 *
 * A card is named by its values as it is held, the active one first: "5/2" is a card whose numbers are 5 and 2, held with 5 active (the rulebook's examples
 * name them so). A test never knows which id a card holds: it finds it by its values.
 */

// --- Setting up

/**
 * The seed of the `i`th game of a test. The deal uses the LOW 32 bits of a seed and the ids of the cards the HIGH bits (`sideSeed`), so two games only
 * differ in both when their seeds differ in both: this one moves the two halves.
 */
export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ana", "bob", "cleo", "dan", "eva"] as const

/** The first `n` players of the tests, in seat order. */
export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

/** A real game, set up and dealt. */
export function newState(n: number, seed: number = seedOf(0)): State {
  return setupGame({ players: players(n), seed })
}

export function viewOf(state: State, viewer: string | null): PlayerView {
  return playerView(state, viewer)
}

// --- Reading a state by values

export function seatOf(state: State, playerId: string): number {
  const seat = state.seats.indexOf(playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

/** The key of the card that holds `id`. */
export function keyOf(state: State, id: number): CardKey {
  const key = CATALOGUE[cardOf(state.ids, id)]
  if (key === undefined) throw new Error(`No card holds the id ${id}`)
  return key
}

/** A card as a test names it: its active value, then its inactive one ("5/2"). */
export function nameOf(state: State, id: number): string {
  const { top, bottom } = CARDS[keyOf(state, id)]
  return state.turned[cardOf(state.ids, id)] ? `${bottom}/${top}` : `${top}/${bottom}`
}

export function names(state: State, ids: readonly number[]): string[] {
  return ids.map((id) => nameOf(state, id))
}

/** The hand of a player, by names, in the order of the hand. */
export function handNames(state: State, playerId: string): string[] {
  return names(state, state.hands[seatOf(state, playerId)]!)
}

/** The set in front of a player, in an area (0 unless said), by names. */
export function setNames(state: State, playerId: string, area = 0): string[] {
  return names(state, state.areas[seatOf(state, playerId)]![area]!)
}

/** The ids of cards of a player's hand, found by their names, each card once. */
export function idsIn(state: State, playerId: string, wanted: readonly string[]): number[] {
  const hand = [...state.hands[seatOf(state, playerId)]!]
  return wanted.map((name) => {
    const at = hand.findIndex((id) => nameOf(state, id) === name)
    if (at < 0) throw new Error(`${playerId} holds no ${name}`)
    return hand.splice(at, 1)[0]!
  })
}

/** Who the game waits for: always one player, or nobody once it is over. */
export function waiting(state: State): string | undefined {
  return GAME.waitingFor!(state)[0]
}

// --- Rigging a table

export type Layout = {
  /** A number of players, or their ids. 3 when missing. */
  players?: number | readonly string[]
  /** The cards in each player's hand, by name. A player who is not named holds nothing. */
  hands?: Record<string, readonly string[]>
  /** The set in front of each player, in their area 0 (Play Area 1 at two players). */
  sets?: Record<string, readonly string[]>
  /** At two players, the set in each player's Play Area 2 (area 1). */
  sets2?: Record<string, readonly string[]>
  /** The discard pile, top first. The cards of the table that nobody named follow it (see `rest`). */
  discard?: readonly string[]
  /** The turn: its player, and its area (0 unless said). The first player when missing. */
  turn?: { player: string; area?: number }
  /** The players who played the last cards from their hand this round, in that order. */
  finishers?: readonly string[]
  /** The letter tokens, or the rounds won, of each player. */
  won?: Record<string, number>
  round?: number
  seed?: number
  /** Where the cards of the table that nobody named go: the bottom of the discard pile (default), or the end of the hand of a player who is not a finisher (`"hands"`, one after the other from the first). */
  rest?: "discard" | "hands"
}

/** The values of a name: "5/2" → [5, 2]. */
function valuesOf(name: string): [number, number] {
  const match = /^(\d+)\/(\d+)$/.exec(name)
  if (!match) throw new Error(`"${name}" is not a card: name it by its values, the active one first ("5/2")`)
  return [Number(match[1]), Number(match[2])]
}

/**
 * A table the test rigged: the cards it names are where it says, each held with its first value active (the ids are those of a real game of that seed); the
 * cards of the table that nobody named go where `rest` says; the cards that the number of players takes out stay out. Nothing is dealt and no turn is
 * started: the state is exactly the one described (a set in the area of the turn stays there).
 */
export function layout(spec: Layout = {}): State {
  const ids = typeof spec.players === "number" ? PLAYER_IDS.slice(0, spec.players) : (spec.players ?? PLAYER_IDS.slice(0, 3))
  const base = setupGame({ players: ids.map((id) => ({ id, nickname: id.toUpperCase() })), seed: spec.seed ?? seedOf(0) })
  const inPlay = cardsInPlay(ids.length)
  const taken = new Set<number>()
  const turned = [...base.turned]
  const take = (name: string): number => {
    const [active, inactive] = valuesOf(name)
    const card = inPlay.find((index) => {
      const { top, bottom } = CARDS[CATALOGUE[index]!]
      return !taken.has(index) && ((top === active && bottom === inactive) || (top === inactive && bottom === active))
    })
    if (card === undefined) throw new Error(`The table holds no more ${name}`)
    taken.add(card)
    turned[card] = CARDS[CATALOGUE[card]!].top !== active
    return base.ids[card]!
  }
  const seat = (player: string): number => {
    const found = ids.indexOf(player)
    if (found < 0) throw new Error(`${player} is not at the table`)
    return found
  }
  const hands = ids.map((id) => (spec.hands?.[id] ?? []).map(take))
  const areas = ids.map((id) => [(spec.sets?.[id] ?? []).map(take), ...(ids.length === 2 ? [(spec.sets2?.[id] ?? []).map(take)] : [])])
  const discard = (spec.discard ?? []).map(take)
  const finishers = (spec.finishers ?? []).map(seat)
  const rest = inPlay.filter((index) => !taken.has(index)).map((index) => base.ids[index]!)
  if (spec.rest === "hands") {
    const holders = ids.map((_, at) => at).filter((at) => !finishers.includes(at))
    rest.forEach((id, i) => hands[holders[i % holders.length]!]!.push(id))
  } else discard.push(...rest)
  const turn = spec.turn === undefined ? { seat: 0, area: 0 } : { seat: seat(spec.turn.player), area: spec.turn.area ?? 0 }
  return {
    ...base,
    turned,
    round: spec.round ?? 1,
    hands,
    areas,
    discard,
    turn,
    finishers,
    won: ids.map((id) => spec.won?.[id] ?? 0),
  }
}

// --- Playing

/** The cards of a player's hand that a test names, played as a set (A). */
export const play = (state: State, playerId: string, cards: readonly string[]): State => step(state, { type: "play", playerId, cards: idsIn(state, playerId, cards) }).state
export const rotate = (state: State, playerId: string): State => step(state, { type: "rotate", playerId }).state
export const deal = (state: State, playerId: string): State => step(state, { type: "deal", playerId }).state

/** The kinds of the events of a step, in order. */
export function kinds(result: { events: readonly DnupLogEntry[] }): string[] {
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

// --- Invariants

/**
 * What must hold for any state of the game, in the middle of a round or between two. Gives what does not, one sentence each: `[]` is a sound state. The
 * tests call it after every move.
 */
export function problems(state: State): string[] {
  const found: string[] = []
  const n = state.seats.length
  const { ids } = state
  const areasPerSeat = n === 2 ? 2 : 1

  // every card of the table is in exactly one place, the cards taken out in none
  if (ids.length !== CATALOGUE.length || new Set(ids).size !== ids.length) found.push("the ids are not 40 different numbers")
  if (state.turned.length !== CATALOGUE.length) found.push("the ways up are not one for each card of the box")
  const sets = state.areas.flat()
  const placed = [...state.hands.flat(), ...sets.flat(), ...state.discard]
  const table = cardsInPlay(n).map((index) => ids[index]!)
  if (placed.length !== table.length || [...placed].sort((a, b) => a - b).join() !== [...table].sort((a, b) => a - b).join()) {
    found.push(`the cards of the table are not each in one place (${placed.length} placed of ${table.length})`)
  }

  // one entry per seat
  for (const [name, list] of Object.entries({ hands: state.hands, areas: state.areas, won: state.won })) {
    if (list.length !== n) found.push(`${name} has ${list.length} entries for ${n} seats`)
  }
  state.areas.forEach((areas, seat) => {
    if (areas.length !== areasPerSeat) found.push(`${state.seats[seat]} has ${areas.length} areas, ${areasPerSeat} expected`)
  })

  // a set is one or more cards of one active value, and the table never holds two sets of one size
  const value = (id: number) => {
    const { top, bottom } = CARDS[keyOf(state, id)]
    return state.turned[cardOf(ids, id)] ? bottom : top
  }
  for (const set of sets) if (set.length > 0 && set.some((id) => value(id) !== value(set[0]!))) found.push(`a set mixes values: ${names(state, set).join(" ")}`)
  const sizes = sets.filter((set) => set.length > 0).map((set) => set.length)
  if (new Set(sizes).size !== sizes.length) found.push(`two sets of one size lie on the table: sizes ${sizes.join(", ")}`)

  // the finishers, the tokens and the end
  const target = targetOf(n)
  if (new Set(state.finishers).size !== state.finishers.length || state.finishers.some((seat) => seat < 0 || seat >= n)) found.push("the finishers are not different seats")
  for (const seat of state.finishers) if (state.hands[seat]!.length > 0) found.push(`${state.seats[seat]} finished and holds cards`)
  if (state.won.some((won) => !Number.isInteger(won) || won < 0)) found.push("a player won a number of tokens that is not a whole number")
  const winners = state.won.filter((won) => won >= target).length
  if (winners > 1) found.push("two players reached what wins")
  const perRound = n === 2 ? 1 : 2
  const over = winners > 0
  const between = state.finishers.length >= perRound
  if (state.finishers.length > perRound) found.push("a round has more finishers than it ends with")
  if (state.round < 1) found.push("no round was dealt")

  // the turn
  if (!over && !between) {
    const { seat, area } = state.turn
    if (seat < 0 || seat >= n || area < 0 || area >= areasPerSeat) found.push("the turn is not at the table")
    else {
      if (state.finishers.includes(seat)) found.push("the turn is a finisher's")
      if (state.hands[seat]!.length === 0) found.push("the player of the turn holds no card")
      if (state.areas[seat]![area]!.length > 0) found.push("the set of the area of the turn was not discarded as the turn began")
    }
    for (let seat = 0; seat < n; seat++) if (!state.finishers.includes(seat) && state.hands[seat]!.length === 0) found.push(`${state.seats[seat]} holds no card and did not finish`)
    if (n > 2 && state.finishers.length > 1) found.push("a round goes on after its second finisher")
  }
  return found
}

// --- Fuzz

/**
 * A legal move for the player the game waits for, drawn from what the view offers them, at random: a set (A) more often than not, else a card added to a set
 * (B), a set taken (C) now and then, or the hand rotated (D). `appetite` is how often a set is played when one can be, `greed` how often a set is taken when
 * nothing is played.
 */
export function randomAction(state: State, rng: Rng, appetite = 0.75, greed = 0.12): Action {
  const playerId = waiting(state)
  if (playerId === undefined) throw new Error("The game waits for nobody")
  const { me, phase } = playerView(state, playerId)
  if (phase.kind === "between") return { type: "deal", playerId }
  const moves = me!.moves!
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!
  if (moves.play.length > 0 && rng() < appetite) {
    const { value, sizes } = pick(moves.play)
    const size = pick(sizes)
    const cards = me!.hand.filter((face) => face.value === value)
    // any `size` of the cards of that value, not only the first ones
    const chosen = shuffle(cards, rng).slice(0, size)
    return { type: "play", playerId, cards: chosen.map((face) => face.id) }
  }
  const roll = rng()
  if (moves.add.length > 0 && roll < 0.5) {
    const { target, area, cards } = pick(moves.add)
    return { type: "add", playerId, card: pick(cards), target, area }
  }
  if (moves.take.length > 0 && roll > 1 - greed) {
    const { target, area } = pick(moves.take)
    return { type: "take", playerId, target, area }
  }
  return { type: "rotate", playerId }
}

/** Plays at random, for the player the game waits for, until `stop` says so. Gives every state met, the first one included. */
export function playRandomly(state: State, seed: number, stop: (state: State) => boolean = () => false, maxMoves = 5000): State[] {
  const rng = createRng(seed)
  const seen = [state]
  let current = state
  for (let i = 0; i < maxMoves && waiting(current) !== undefined && !stop(current); i++) {
    current = step(current, randomAction(current, rng)).state
    seen.push(current)
  }
  return seen
}
