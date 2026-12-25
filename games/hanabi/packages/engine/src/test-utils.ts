import { type PlayerInfo, type Rng, keyOfId, seatOf } from "@pbgo/engine-kit"
import type { OptionValues } from "@pbgo/engine-kit"
import { pendingTile } from "./actions"
import { CLUE_COLORS, CLUE_TOKENS, COLORS, type Color, type Face, MISTAKES_TO_LOSE, TOP_VALUE, VALUES, type Value, faceKey, partsOf } from "./catalogue"
import { GAME } from "./game"
import { handSize, newHeld, tableCatalogue } from "./machine"
import { colorsInPlay } from "./options"
import { setupGame } from "./setup"
import type { Action, HanabiLogEntry, HanabiStep, HeldCard, State } from "./types"
import { playerView } from "./view"
import { step } from "./flow"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are never written again here (the one exception is the
 * score of a finished game in `simulation.test.ts`, written a second time on purpose, from the names of the faces, to be compared with the engine's).
 * Cards are named by their face and found by it in the state, because a test never knows which id a card holds.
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
export function newState(n: number, seed: number = seedOf(0), options?: OptionValues): State {
  return setupGame({ players: players(n), seed, options })
}

/** The values of a firework in the order it is built: from 1 up, the black one from 5 down (Grands Feux, p. 10). */
export function buildOrder(color: Color): Value[] {
  return color === "black" ? [...VALUES].reverse() : [...VALUES]
}

/** The three expansions, all on: a table that plays every card and every tile. */
export const ALL_EXPANSIONS: OptionValues = { "hanabi-avalanche-of-colors": true, "hanabi-black-powder": true, "hanabi-5-flamboyants": true }

// --- Reading a state by faces

/** The seat of a player of the table (`seatOf` of the kit, which a test that names somebody who is not at the table must not get a `-1` from). */
export function seatIn(state: State, playerId: string): number {
  const seat = seatOf(state.seats, playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

/** The faces of a list of ids, in the same order. */
export function names(state: State, ids: readonly number[]): Face[] {
  return ids.map((id) => keyOfId(state.ids, tableCatalogue(state), id))
}

/** The row of a player's hand, from its left end. */
export function handOf(state: State, playerId: string): HeldCard[] {
  return state.hands[seatIn(state, playerId)]!
}

/** The faces of a player's hand, from its left end. */
export function handNames(state: State, playerId: string): Face[] {
  return names(
    state,
    handOf(state, playerId).map((card) => card.id),
  )
}

/** The faces of the discard pile, oldest first. */
export function discardNames(state: State): Face[] {
  return names(state, state.discard)
}

/** The faces of the draw pile, top first. */
export function deckNames(state: State): Face[] {
  return names(state, state.deck)
}

/** The heights of the fireworks, by colour. */
export function heightsOf(state: State): Record<Color, number> {
  return Object.fromEntries(colorsInPlay(state.options).map((color) => [color, state.fireworks[COLORS.indexOf(color)]?.length ?? 0])) as Record<Color, number>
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

/** The id of the first card of `face` in a player's hand. */
export function cardIn(state: State, playerId: string, face: Face): number {
  const card = handOf(state, playerId).find((held) => keyOfId(state.ids, tableCatalogue(state), held.id) === face)
  if (card === undefined) throw new Error(`${playerId} holds no ${face}`)
  return card.id
}

// --- Rigging a table

export type Layout = {
  /** A number of players, or their ids. 3 when missing. */
  players?: number | readonly string[]
  /** Whose turn it is. The first player when missing. */
  turn?: string
  /** The hands, by the faces they hold, from the left end. A player who is not named holds cards that nobody asked for, as many as a hand holds. */
  hands?: Record<string, readonly Face[]>
  /** The heights of the fireworks, by colour: `{ red: 3 }` lays the red 1, 2 and 3. */
  fireworks?: Partial<Record<Color, number>>
  /** The discard pile, oldest first. */
  discard?: readonly Face[]
  /** The draw pile, top first. The rest of the box follows below it (see `rest`). */
  deck?: readonly Face[]
  /** Where the cards of the box that nobody asked for go: the bottom of the draw pile (default), or nowhere (`"away"`: a draw pile as short as the test says). */
  rest?: "deck" | "away"
  /** The blue tokens in the lid, 8 when missing. */
  clues?: number
  /** The red tokens in the lid, 0 when missing. */
  mistakes?: number
  /** The turns of the last round still to be played. */
  turnsLeft?: number | null
  seed?: number
  /** The options of the table: the expansions it plays. */
  options?: OptionValues
}

/**
 * A table the test rigged: the cards it names are where it says (the ids are the ones of a real game of that seed), the cards of the hands it does not name
 * are taken from the end of the box, and the rest of the box goes below the draw pile. Nothing is dealt: the state is exactly the one described.
 */
export function layout(spec: Layout = {}): State {
  const seated = typeof spec.players === "number" ? PLAYER_IDS.slice(0, spec.players) : (spec.players ?? PLAYER_IDS.slice(0, 3))
  const base = setupGame({ players: seated.map((id) => ({ id, nickname: id.toUpperCase() })), seed: spec.seed ?? seedOf(0), options: spec.options })
  const catalogue = tableCatalogue(base)
  const taken = new Set<number>()
  const take = (face: Face): number => {
    const index = catalogue.findIndex((card, i) => card === face && !taken.has(i))
    if (index < 0) throw new Error(`The box holds no more "${face}"`)
    taken.add(index)
    return base.ids[index]!
  }
  const fireworks = COLORS.map((color) => buildOrder(color).slice(0, spec.fireworks?.[color] ?? 0).map((value) => take(faceKey(color, value))))
  const named = {
    hands: seated.map((id) => spec.hands?.[id]?.map(take)),
    discard: (spec.discard ?? []).map(take),
    top: (spec.deck ?? []).map(take),
  }
  // the cards a hand gets when the test does not name them: the last cards of the box that are left, so that the draw pile keeps its 1s on top
  const spare = (): number => {
    for (let i = catalogue.length - 1; i >= 0; i--) {
      if (!taken.has(i)) {
        taken.add(i)
        return base.ids[i]!
      }
    }
    throw new Error("The box has nothing left to fill the table with")
  }
  const size = handSize(seated.length)
  const hands = named.hands.map((hand) => (hand ?? Array.from({ length: size }, spare)).map(newHeld))
  const rest = base.ids.filter((_, index) => !taken.has(index))
  const turn = seatOf(seated, spec.turn ?? seated[0]!)
  if (turn < 0) throw new Error(`${spec.turn} is not at the table`)
  return {
    ...base,
    turn,
    hands,
    fireworks,
    discard: named.discard,
    deck: [...named.top, ...(spec.rest === "away" ? [] : rest)],
    clues: spec.clues ?? CLUE_TOKENS,
    mistakes: spec.mistakes ?? 0,
    turnsLeft: spec.turnsLeft ?? null,
  }
}

// --- Playing

/** The player plays the first card of `face` of their hand. */
export function playStep(state: State, playerId: string, face: Face): HanabiStep {
  return step(state, { type: "play", playerId, card: cardIn(state, playerId, face) })
}

export function playCard(state: State, playerId: string, face: Face): State {
  return playStep(state, playerId, face).state
}

/** The player discards the first card of `face` of their hand. */
export function discardStep(state: State, playerId: string, face: Face): HanabiStep {
  return step(state, { type: "discard", playerId, card: cardIn(state, playerId, face) })
}

export function discardCard(state: State, playerId: string, face: Face): State {
  return discardStep(state, playerId, face).state
}

/** `by` tells `to` about one colour or one value of their hand. */
export function clueStep(state: State, by: string, to: string, told: { color: Color } | { value: Value }): HanabiStep {
  return step(state, { type: "clue", playerId: by, target: to, ...told })
}

export function giveClue(state: State, by: string, to: string, told: { color: Color } | { value: Value }): State {
  return clueStep(state, by, to, told).state
}

/** The kinds of the events of a step, in order. */
export function kinds(result: { events: readonly HanabiLogEntry[] }): string[] {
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
 * What must hold for any state of the game. Gives what does not, one sentence each: `[]` is a sound state. The tests call it after every move. `rigged`:
 * the state was made by `layout` with `rest: "away"`, so the cards that nobody named are nowhere.
 */
export function problems(state: State, options: { rigged?: boolean } = {}): string[] {
  const found: string[] = []
  const n = state.seats.length
  const { ids } = state

  // every card is in exactly one place
  const held = state.hands.flat()
  const placed = [...state.deck, ...held.map((card) => card.id), ...state.fireworks.flat(), ...state.discard]
  const catalogue = tableCatalogue(state)
  if (ids.length !== catalogue.length || new Set(ids).size !== ids.length) found.push(`the ids are not ${catalogue.length} different numbers`)
  if (new Set(placed).size !== placed.length) found.push("a card is in two places")
  if (placed.some((id) => !ids.includes(id))) found.push("a card that is not one of the table is in play")
  if (!options.rigged && placed.length !== ids.length) found.push(`the cards are not each in one place (${placed.length} placed of ${ids.length})`)

  // the table
  if (n < 2 || n > 5) found.push(`${n} seats are not a table of 2 to 5`)
  if (state.hands.length !== n) found.push(`${state.hands.length} hands for ${n} seats`)
  if (state.fireworks.length !== COLORS.length) found.push(`${state.fireworks.length} fireworks for ${COLORS.length} colours`)
  if (!Number.isInteger(state.turn) || state.turn < 0 || state.turn >= n) found.push("the turn is not a seat")
  if (!Number.isInteger(state.clues) || state.clues < 0 || state.clues > CLUE_TOKENS) found.push(`${state.clues} blue tokens in the lid`)
  if (!Number.isInteger(state.mistakes) || state.mistakes < 0 || state.mistakes > MISTAKES_TO_LOSE) found.push(`${state.mistakes} red tokens in the lid`)
  if (state.turnsLeft !== null && (!Number.isInteger(state.turnsLeft) || state.turnsLeft < 0 || state.turnsLeft > n)) found.push(`${state.turnsLeft} turns left in the last round`)
  if (state.turnsLeft !== null && state.deck.length > 0) found.push("the last round runs while the draw pile still has cards")

  // the fireworks: the cards of their colour, from 1 up (the black one from 5 down), one of each value; none for a colour the table does not play
  state.fireworks.forEach((cards, i) => {
    const color = COLORS[i]!
    const expected = buildOrder(color).slice(0, cards.length).map((value) => faceKey(color, value))
    if (cards.length > TOP_VALUE || names(state, cards).join() !== expected.join()) found.push(`the ${color} firework is not its cards in order`)
    if (cards.length > 0 && !colorsInPlay(state.options).includes(color)) found.push(`a ${color} firework at a table that does not play it`)
  })
  if ((state.tiles?.length ?? 0) + (state.spentTiles?.length ?? 0) !== (state.tiles === undefined ? 0 : 6)) found.push("the bonus tiles are not six")

  // the hands: their size while the draw pile has cards; one card fewer once their holder has played or discarded in the last round, or played the card
  // that ended the game
  const size = handSize(n)
  // that ended the game, or played the card that turned a bonus tile they still apply (they draw once it is applied)
  const strict = state.turnsLeft === null && !GAME.isOver(state) && !options.rigged
  state.hands.forEach((hand, seat) => {
    const waits = pendingTile(state) !== null && seat === state.turn
    if (hand.length > size || hand.length < size - 1 || (strict && !waits && hand.length !== size)) found.push(`${state.seats[seat]} holds ${hand.length} cards`)
  })

  // the notes are true: a card pointed out for a colour or a value has it, a colour or a value it was told it is not, it has not
  for (const card of held) {
    if (!ids.includes(card.id)) continue
    const { color, value } = partsOf(keyOfId(ids, tableCatalogue(state), card.id))
    if (card.color !== null && card.color !== color && color !== "multi") found.push(`a ${color} card is noted ${card.color}`)
    if (card.value !== null && card.value !== value) found.push(`a ${value} is noted ${card.value}`)
    if (card.notColors.includes(color)) found.push(`a ${color} card is noted as not ${color}`)
    if (card.notValues.includes(value)) found.push(`a ${value} is noted as not ${value}`)
    if (card.notColors.join() !== COLORS.filter((c) => card.notColors.includes(c)).join() || new Set(card.notColors).size !== card.notColors.length) found.push("the colours a card is not are not in the order of COLORS")
    if (card.notValues.join() !== VALUES.filter((v) => card.notValues.includes(v)).join() || new Set(card.notValues).size !== card.notValues.length) found.push("the values a card is not are not in order")
    if (typeof card.shifted !== "boolean") found.push("a card is neither shifted nor in line")
  }
  return found
}

// --- Random play

/** A piece of information to a random teammate of `playerId`: a random colour or value, which their hand may not hold (p. 3 allows it). */
function randomClue(state: State, playerId: string, rng: Rng): Action {
  const others = state.seats.filter((id) => id !== playerId)
  const target = others[Math.floor(rng() * others.length)]!
  return rng() < 0.5 ? { type: "clue", playerId, target, color: CLUE_COLORS[Math.floor(rng() * CLUE_COLORS.length)]! } : { type: "clue", playerId, target, value: VALUES[Math.floor(rng() * VALUES.length)]! }
}

/** The bonus tile the player of the turn applies, at random among what it may take (5 Flamboyants). */
function randomBonus(state: State, playerId: string, rng: Rng): Action | null {
  const tile = pendingTile(state)
  if (tile === null) return null
  if (tile === "colorClue" || tile === "numberClue") {
    const clue = randomClue(state, playerId, rng) as Extract<Action, { type: "clue" }>
    const { target } = clue
    return tile === "colorClue" ? { type: "bonus", playerId, target, color: CLUE_COLORS[Math.floor(rng() * CLUE_COLORS.length)]! } : { type: "bonus", playerId, target, value: VALUES[Math.floor(rng() * VALUES.length)]! }
  }
  const cards = playerView(state, playerId).bonus!.cards
  return { type: "bonus", playerId, card: cards[Math.floor(rng() * cards.length)]! }
}

/** A legal action of a turn for the player the game waits for, at random: the choices a table makes. */
export function randomAction(state: State, rng: Rng): Action {
  const [playerId] = waiting(state)
  if (playerId === undefined) throw new Error("The game waits for nobody")
  const bonus = randomBonus(state, playerId, rng)
  if (bonus !== null) return bonus
  const hand = handOf(state, playerId)
  const card = hand[Math.floor(rng() * hand.length)]!.id
  const roll = rng()
  if (state.clues > 0 && roll < 0.4) return randomClue(state, playerId, rng)
  if (state.clues < CLUE_TOKENS && roll < 0.7) return { type: "discard", playerId, card }
  return { type: "play", playerId, card }
}

/** Whether a card of the state fits its firework now, read from its face: written again from p. 5 (the black one built downwards, Grands Feux, p. 10). */
function fitsNow(state: State, id: number): boolean {
  const { color, value } = partsOf(keyOfId(state.ids, tableCatalogue(state), id))
  return buildOrder(color)[state.fireworks[COLORS.indexOf(color)]?.length ?? 0] === value
}

/** Whether a card of the state is of no more use, read from its face: its firework already holds its value. */
function deadNow(state: State, id: number): boolean {
  const { color, value } = partsOf(keyOfId(state.ids, tableCatalogue(state), id))
  return buildOrder(color).slice(0, state.fireworks[COLORS.indexOf(color)]?.length ?? 0).includes(value)
}

/**
 * A legal action of a turn for a player who sees their own cards, which a test can: they play a card that fits, most of the time; else, with the lid full,
 * they give information at random; else they give some now and then, or discard a card of no more use, else one that is not a 5. They make no mistake, so
 * they reach the last round and, now and then, the five fireworks, where a random player loses to their mistakes.
 */
export function knowingAction(state: State, rng: Rng): Action {
  const [playerId] = waiting(state)
  if (playerId === undefined) throw new Error("The game waits for nobody")
  const bonus = randomBonus(state, playerId, rng)
  if (bonus !== null) return bonus
  const hand = handOf(state, playerId).map((card) => card.id)
  const fitting = hand.filter((id) => fitsNow(state, id))
  if (fitting.length > 0 && rng() < 0.95) return { type: "play", playerId, card: fitting[Math.floor(rng() * fitting.length)]! }
  if (state.clues === CLUE_TOKENS || (state.clues > 0 && rng() < 0.25)) return randomClue(state, playerId, rng)
  const dead = hand.filter((id) => deadNow(state, id))
  const spare = hand.filter((id) => partsOf(keyOfId(state.ids, tableCatalogue(state), id)).value !== (partsOf(keyOfId(state.ids, tableCatalogue(state), id)).color === "black" ? 1 : TOP_VALUE))
  const pool = dead.length > 0 ? dead : spare.length > 0 ? spare : hand
  return { type: "discard", playerId, card: pool[Math.floor(rng() * pool.length)]! }
}
