import { type PlayerInfo, type Rng, type Submissions, createRng, issueIds, keyOfId, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { CATALOGUE, type CardKey } from "./catalogue"
import { GAME } from "./game"
import { MISSIONS, MISSION_KEYS, type MissionKey } from "./missions"
import { allowedBets, missionOf, playableOf, sortHand } from "./machine"
import { setupGame } from "./setup"
import type { Action, Chosen, PiliPiliStep, Play, Row, Stage, State } from "./types"
import { playerView } from "./view"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are not written again here, but for the small model of the booklet in `modelWinner` and `modelPilis`, written a
 * second time on purpose from the names of the faces, to be compared with the engine's. Cards are named by their face and found by it in the state: a test never knows which id a card holds.
 */

// --- Setting up

/** The seed of the `i`th game of a test: the deal uses the LOW 32 bits of a seed and the ids of the cards the HIGH bits (`sideSeed`), so this one moves both halves. */
export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ann", "bob", "cid", "dee", "eve", "fay", "gus", "hal"] as const

/** The first `n` players of the tests, in seat order. */
export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

/** A real game, set up and dealt: the bets of round 1 are open. */
export function newState(n: number, seed: number = seedOf(0), options: Record<string, unknown> = {}): State {
  return setupGame({ players: players(n), seed, options })
}

/** Plays an action and gives the new state. */
export const act = (state: State, action: Action): State => step(state, action).state

/** Plays an action and gives what it said. */
export const said = (state: State, action: Action): PiliPiliStep => step(state, action)

/** The code of the refusal that `run` throws. A plain error is rethrown: it is a bug, not a refusal. */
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

/** Who the game waits for. */
export const waiting = (state: State): string[] => [...GAME.waitingFor!(state)]

export const viewOf = playerView

// --- Reading a state by faces

/** The seat of a player of the table. */
export function seatIn(state: State, playerId: string): number {
  const seat = seatOf(state.seats, playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

/** The faces of a list of ids, in the same order. */
export const names = (state: State, ids: readonly number[]): CardKey[] => ids.map((id) => keyOfId(state.ids, CATALOGUE, id))

/** The faces in a player's hand. */
export const handNames = (state: State, playerId: string): CardKey[] => names(state, state.hands[seatIn(state, playerId)]!)

/** The id of the card of the face `key` in a player's hand. */
export function cardIn(state: State, playerId: string, key: CardKey): number {
  const id = state.hands[seatIn(state, playerId)]!.find((card) => keyOfId(state.ids, CATALOGUE, card) === key)
  if (id === undefined) throw new Error(`${playerId} holds no ${key}`)
  return id
}

/** Every bet made in the order of the table from the dealer: `amounts` by seat (0 when missing). */
export function betAll(state: State, amounts?: readonly number[]): State {
  let s = state
  for (let i = 0; i < s.seats.length; i++) {
    const seat = (s.dealer + i) % s.seats.length
    s = act(s, { type: "bet", playerId: s.seats[seat]!, amount: amounts?.[seat] ?? 0 })
  }
  return s
}

/** `playerId` plays their card of the face `key`, the Joker with `value`. */
export function playKey(state: State, playerId: string, key: CardKey, value?: number): State {
  return act(state, { type: "play", playerId, card: cardIn(state, playerId, key), ...(value === undefined ? {} : { value }) })
}

// --- Rigging a table

/** A card played, as a test names it: who played it (a seat), its face, and the Joker's value. */
export type PlaySpec = readonly [seat: number, key: CardKey, value?: number]

export type Layout = {
  /** The hands, by seat. The number of players is their number. */
  hands: readonly (readonly CardKey[])[]
  /** The mission of the round (`null` when missing: none). */
  mission?: MissionKey | null
  /** The dealer. Seat 0 when missing. */
  dealer?: number
  /** The bets, by seat; every bet missing when missing. */
  bets?: readonly (number | null)[]
  /** The stage; `bet` while a bet is missing, `play` once they are all in, when missing. */
  stage?: Stage
  /** The trick going on, and the tricks taken this round. */
  trick?: readonly PlaySpec[]
  taken?: readonly (readonly PlaySpec[])[]
  /** The partners picked, by seat (Partner). */
  partners?: readonly string[]
  /** The score sheet of the rounds before; none when missing. */
  sheet?: readonly Row[]
  /** The look of Three seconds or Blind is on. */
  look?: boolean
  seed?: number
}

/** A table built from the names of the cards: each face asked for takes its card, and the cards nobody asked for are set aside. The streams start at fixed positions. */
export function layout(spec: Layout): State {
  const n = spec.hands.length
  const seats = PLAYER_IDS.slice(0, n) as unknown as string[]
  const ids = issueIds(CATALOGUE.length, createRng(spec.seed ?? 7))
  const used = new Set<number>()
  const take = (key: CardKey): number => {
    const index = CATALOGUE.indexOf(key)
    if (index < 0 || used.has(index)) throw new Error(`No ${key} is left in the box`)
    used.add(index)
    return ids[index]!
  }
  const toPlay = ([seat, key, value]: PlaySpec): Play => (value === undefined ? { seat, card: take(key) } : { seat, card: take(key), value })
  const s0 = { ids }
  const hands = spec.hands.map((hand) => sortHand(s0, hand.map(take)))
  const trick = (spec.trick ?? []).map(toPlay)
  const taken = (spec.taken ?? []).map((plays) => plays.map(toPlay))
  const deck = ids.filter((_, index) => !used.has(index))
  const bets = spec.bets ? [...spec.bets] : seats.map(() => null)
  const mission = spec.mission === undefined || spec.mission === null ? null : MISSION_KEYS.indexOf(spec.mission)
  const partners: Submissions<string> = spec.partners ? Object.fromEntries(seats.map((id, seat) => [id, spec.partners![seat]!])) : {}
  const together: Submissions<Chosen> = mission !== null && MISSIONS[MISSION_KEYS[mission]!].kind === "together" ? Object.fromEntries(seats.map((id) => [id, null])) : {}
  const stage = spec.stage ?? (bets.some((bet) => bet === null) ? "bet" : "play")
  return {
    options: { missions: "all" },
    seats,
    ids,
    rng: 1,
    idsRng: 2,
    round: (spec.sheet?.length ?? 0) + (stage === "scored" ? 0 : 1),
    dealer: spec.dealer ?? 0,
    missions: [],
    mission,
    stage,
    look: spec.look ?? false,
    hands,
    deck,
    bets,
    passes: stage === "pass" ? Object.fromEntries(seats.map((id) => [id, null])) : {},
    partners,
    together: stage === "play" ? together : {},
    trick,
    taken,
    swapWith: null,
    gives: {},
    sheet: (spec.sheet ?? []).map((row) => ({ ...row, bets: [...row.bets], tricks: [...row.tricks], pilis: [...row.pilis] })),
  }
}

// --- A small model of the booklet, from the names of the faces

type Named = { key: CardKey; value?: number }

const printed = (key: CardKey): number | null => (key === "joker" ? null : Number(key.slice(2)))

/** Who wins a trick (p. 5), written again from the names: the highest value, the lowest with Reversed; a numbered card beats a Joker of the same value. */
export function modelWinner(trick: readonly Named[], reversed: boolean): number {
  let best = 0
  const worth = (card: Named) => {
    const value = printed(card.key) ?? card.value!
    return reversed ? -value : value
  }
  trick.forEach((card, i) => {
    const [mine, theirs] = [worth(card), worth(trick[best]!)]
    if (mine > theirs || (mine === theirs && card.key !== "joker" && trick[best]!.key === "joker")) best = i
  })
  return best
}

/** The cards of a trick, by name. */
export const namedTrick = (state: State, plays: readonly Play[]): Named[] =>
  plays.map((play) => (play.value === undefined ? { key: keyOfId(state.ids, CATALOGUE, play.card) } : { key: keyOfId(state.ids, CATALOGUE, play.card), value: play.value }))

/** The Pilis a round gives each seat, written again from the booklet (pp. 5, 16–19): the missed tricks, the hot tricks, the first and the last trick, the partner's, and those given back, never under 0. */
export function modelPilis(state: State, before: readonly number[]): number[] {
  const mission = missionOf(state)
  const kind = mission?.mission.kind
  const reversed = kind === "reversed"
  const winners = state.taken.map((trick) => trick[modelWinner(namedTrick(state, trick), reversed)]!.seat)
  const tricks = state.seats.map((_, seat) => winners.filter((winner) => winner === seat).length)
  const bets = state.bets.map((bet) => bet!)
  const own = bets.map((bet, seat) => Math.abs(bet - tricks[seat]!))
  if (mission?.mission.kind === "hot") {
    const hot = mission.mission.numbers
    state.taken.forEach((trick, t) => {
      if (namedTrick(state, trick).some((card) => hot.includes(printed(card.key) ?? -1))) own[winners[t]!]! += 1
    })
  }
  if (kind === "first-last") {
    own[winners[0]!]! += 1
    own[winners.at(-1)!]! += 1
  }
  const total = kind === "partner" ? own.map((pilis, seat) => pilis + own[seatIn(state, state.partners[state.seats[seat]!]!)]!) : own
  return total.map((pilis, seat) => {
    const back = kind === "bet-kept" && bets[seat] === tricks[seat] ? bets[seat]! : 0
    return Math.max(0, before[seat]! + pilis - back) - before[seat]!
  })
}

// --- The invariants of a state

/** What does not hold in `state`, one sentence each: `[]` for a sound state. */
export function problems(state: State): string[] {
  const s = state
  const found: string[] = []
  const plays = [...s.taken.flat(), ...s.trick]
  const all = [...s.hands.flat(), ...s.deck, ...plays.map((play) => play.card)]
  if (all.length !== CATALOGUE.length || new Set(all).size !== CATALOGUE.length) found.push(`the cards are not each in one place: ${all.length} cards, ${new Set(all).size} different`)
  if (new Set(s.ids).size !== CATALOGUE.length || !all.every((id) => s.ids.includes(id))) found.push("a card holds no id of the table, or two cards one id")
  const deal = missionOf(s)?.mission.deal ?? 5
  const extra = missionOf(s)?.mission.kind === "one-more" && s.stage !== "bet" ? 1 : 0
  s.hands.forEach((hand, seat) => {
    const played = plays.filter((play) => play.seat === seat).length
    if (hand.length + played !== deal + extra) found.push(`seat ${seat} holds ${hand.length} cards and played ${played} of the ${deal + extra}`)
    if (names(s, hand).join() !== names(s, sortHand(s, hand)).join()) found.push(`seat ${seat}'s hand is not sorted`)
  })
  for (const play of plays) {
    const joker = keyOfId(s.ids, CATALOGUE, play.card) === "joker"
    if (joker && (play.value === undefined || play.value < 0 || play.value > 56)) found.push("the Joker was played with no value")
    if (!joker && play.value !== undefined) found.push("a numbered card was played with a value")
  }
  if (s.trick.length >= s.seats.length) found.push("a complete trick was not taken")
  for (const trick of s.taken) if (trick.length !== s.seats.length) found.push(`a trick of ${trick.length} cards was taken`)
  if (s.sheet.length !== s.round && s.sheet.length !== s.round - 1) found.push(`the sheet has ${s.sheet.length} rows in round ${s.round}`)
  if ((s.stage === "scored") !== (s.sheet.length === s.round)) found.push("the stage and the sheet disagree on the round being scored")
  if (s.stage === "scored" && (s.hands.some((hand) => hand.length > 0) || s.trick.length > 0)) found.push("a round was scored before its last trick")
  if (s.stage !== "bet" && s.bets.some((bet) => bet === null)) found.push("the round went on before every bet was in")
  if (s.stage === "bet" && (plays.length > 0 || (!s.look && s.lookClock !== undefined))) found.push("a card was played during the bets, or a look clock runs with no look")
  if (s.look && s.stage !== "bet") found.push("the look lasts after the bets")
  if (s.dealClock && (s.look || s.lookClock || s.stage !== "bet" || s.bets.some((bet) => bet !== null))) found.push("the hands are being dealt during the look, or after a bet")
  let total = 0
  for (const [seat, bet] of s.bets.entries()) {
    if (bet === null) continue
    total += bet
    const tricks = deal + (missionOf(s)?.mission.kind === "one-more" ? 1 : 0)
    if (!Number.isInteger(bet) || bet < 0 || bet > tricks) found.push(`seat ${seat} bet ${bet}`)
  }
  if (s.bets.every((bet) => bet !== null) && total === deal + (missionOf(s)?.mission.kind === "one-more" ? 1 : 0)) found.push(`the bets add up to the tricks, ${total}`)
  let running = s.seats.map(() => 0)
  for (const row of s.sheet) {
    running = running.map((value, seat) => value + row.pilis[seat]!)
    if (running.some((value) => value < 0)) found.push("a total of Pilis went under 0")
  }
  return found
}

// --- Playing at random

/** A legal action for a player the game waits for, chosen at random: whatever the step asks, the Joker at a random value. */
export function randomAction(state: State, rng: Rng): Action {
  const who = waiting(state)
  const playerId = who[Math.floor(rng() * who.length)]!
  const seat = seatIn(state, playerId)
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rng() * items.length)]!
  const other = () => pick(state.seats.filter((id) => id !== playerId))
  switch (state.stage) {
    case "bet":
      return { type: "bet", playerId, amount: pick(allowedBets(state, seat)) }
    case "pass": {
      const mission = missionOf(state)!.mission
      const count = mission.kind === "pass" ? mission.count : 0
      const hand = [...state.hands[seat]!].sort(() => rng() - 0.5)
      return { type: "pass", playerId, cards: hand.slice(0, count) }
    }
    case "partner":
      return { type: "partner", playerId, target: other() }
    case "play": {
      const card = pick(playableOf(state, seat))
      return keyOfId(state.ids, CATALOGUE, card) === "joker" ? { type: "play", playerId, card, value: Math.floor(rng() * 57) } : { type: "play", playerId, card }
    }
    case "pick":
      return { type: "swap", playerId, target: other() }
    case "give":
      return { type: "give", playerId, card: pick(state.hands[seat]!) }
    case "scored":
      return { type: "deal", playerId }
  }
}
