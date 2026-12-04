import { type PlayerInfo, type Rng, createRng, issueIds, keyOfId, openSubmissions, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { CATALOGUE, type CardKey, TRUMP } from "./catalogue"
import { GAME } from "./game"
import { cardsOf, handCount, isScored, leaderOf, orderOf, playableOf, stageOf, winnerOf } from "./machine"
import type { Declaration } from "./scoring"
import { setupGame } from "./setup"
import type { Action, Play, Row, SkullKingStep, State } from "./types"
import { playerView } from "./view"

/**
 * Helpers shared by the tests. They build states and actions and check invariants; the rules are not written again here, but for the small model of the booklet in `modelWinner` and `modelPoints`,
 * written a second time on purpose, from the names of the faces, to be compared with the engine's. Cards are named by their face and found by it in the state: a test never knows which id a card holds.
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

/** A real game, set up and dealt: the bids of round 1 are open. */
export function newState(n: number, seed: number = seedOf(0)): State {
  return setupGame({ players: players(n), seed })
}

/** Plays an action and gives the new state. */
export const act = (state: State, action: Action): State => step(state, action).state

/** Plays an action and gives what it said: the new state and the entries of the log. */
export const said = (state: State, action: Action): SkullKingStep => step(state, action)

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

/** The faces in a player's hand, in the order of the hand. */
export const handNames = (state: State, playerId: string): CardKey[] => names(state, state.hands[seatIn(state, playerId)]!)

/** The id of the first card of the face `key` in a player's hand. */
export function cardIn(state: State, playerId: string, key: CardKey): number {
  const id = state.hands[seatIn(state, playerId)]!.find((card) => keyOfId(state.ids, CATALOGUE, card) === key)
  if (id === undefined) throw new Error(`${playerId} holds no ${key}`)
  return id
}

/** Every bid made: `amounts` by seat (0 for every seat when missing). The last bid shows them all. */
export function bidAll(state: State, amounts?: readonly number[]): State {
  return state.seats.reduce((s, playerId, seat) => act(s, { type: "bid", playerId, amount: amounts?.[seat] ?? 0 }), state)
}

/** `playerId` plays their card of the face `key`, the Tigress with `as`. */
export function playKey(state: State, playerId: string, key: CardKey, as?: Declaration): State {
  return act(state, { type: "play", playerId, card: cardIn(state, playerId, key), ...(as === undefined ? {} : { as }) })
}

// --- Rigging a table

/** A card played, as a test names it: who played it (a seat, `null` for Graybeard's ghost), its face, and what the Tigress was declared as. */
export type PlaySpec = readonly [seat: number | null, key: CardKey, as?: Declaration]

export type Layout = {
  /** The hands, by seat. The number of players is their number. */
  hands: readonly (readonly CardKey[])[]
  /** The dealer. The last seat when missing, so that seat 0 leads the first trick. */
  dealer?: number
  /** The round. When missing, the cards dealt to each hand: those of seat 0, in its hand and played. */
  round?: number
  /** At two players, Graybeard's ghost's pile, top first. */
  ghost?: readonly CardKey[]
  /** The bids, by seat: `null` for a bid not made. Every bid missing when missing, the bids open. */
  bids?: readonly (number | null)[]
  /** The trick going on. */
  trick?: readonly PlaySpec[]
  /** The tricks taken this round. */
  taken?: readonly (readonly PlaySpec[])[]
  /**
   * The score sheet of the rounds before, one row each. When missing, a row for each round before `round`: the last seat bid every trick and took them (at two players Graybeard's ghost took them and
   * nobody bid), every other seat bid 0 and took none.
   */
  sheet?: readonly Row[]
  seed?: number
}

/**
 * A table built from the names of the cards: each face asked for takes a card of that face that no other took, and the cards nobody asked for are the deck. The ids are issued from `seed`; the streams
 * start at fixed positions, so that what the table does next is the same every time.
 */
export function layout(spec: Layout): State {
  const n = spec.hands.length
  const seats = PLAYER_IDS.slice(0, n) as unknown as string[]
  const ids = issueIds(CATALOGUE.length, createRng(spec.seed ?? 7))
  const used = new Set<number>()
  const take = (key: CardKey): number => {
    const index = CATALOGUE.findIndex((face, i) => face === key && !used.has(i))
    if (index < 0) throw new Error(`No ${key} is left in the box`)
    used.add(index)
    return ids[index]!
  }
  const toPlay = ([seat, key, as]: PlaySpec): Play => (as === undefined ? { seat, card: take(key) } : { seat, card: take(key), as })
  const hands = spec.hands.map((hand) => hand.map(take))
  const ghost = (spec.ghost ?? []).map(take)
  const trick = (spec.trick ?? []).map(toPlay)
  const taken = (spec.taken ?? []).map((plays) => plays.map(toPlay))
  const deck = ids.filter((_, index) => !used.has(index))
  const playedBy0 = [...taken.flat(), ...trick].filter((play) => play.seat === 0).length
  const bids = openSubmissions<number>(seats)
  spec.bids?.forEach((amount, seat) => {
    if (amount !== null) bids[seats[seat]!] = amount
  })
  const round = spec.round ?? spec.hands[0]!.length + playedBy0
  const filler = (r: number): Row => {
    const hands = n + (n === 2 ? 1 : 0)
    const cards = Math.min(r, 10, Math.floor(CATALOGUE.length / hands))
    const last = (seat: number) => n > 2 && seat === n - 1
    return { bids: seats.map((_, seat) => (last(seat) ? cards : 0)), tricks: seats.map((_, seat) => (last(seat) ? cards : 0)), bonus: seats.map(() => 0) }
  }
  const sheet = spec.sheet ?? Array.from({ length: round - 1 }, (_, i) => filler(i + 1))
  return {
    options: {},
    seats,
    ids,
    rng: 1,
    idsRng: 2,
    round,
    dealer: spec.dealer ?? n - 1,
    hands,
    ghost,
    deck,
    bids,
    trick,
    taken,
    sheet: sheet.map((row) => ({ bids: [...row.bids], tricks: [...row.tricks], bonus: [...row.bonus] })),
  }
}

// --- A small model of the booklet, from the names of the faces

type Named = { key: CardKey; as?: Declaration }

/** What a card is in a trick, read from its name (pp. 10–11). */
function modelRole(card: Named): "escape" | "suited" | "mermaid" | "pirate" | "skull-king" {
  if (card.key === "tigress") return card.as === "pirate" ? "pirate" : "escape"
  if (card.key === "escape") return "escape"
  if (card.key === "skull-king") return "skull-king"
  if (card.key.startsWith("mermaid-")) return "mermaid"
  if (card.key.startsWith("pirate-")) return "pirate"
  return "suited"
}

const suitOfName = (key: CardKey) => key.slice(0, key.lastIndexOf("-"))
const numberOfName = (key: CardKey) => Number(key.slice(key.lastIndexOf("-") + 1))

/** Who wins a trick, the booklet's list in its order (pp. 8–11), written again from the names of the cards. */
export function modelWinner(trick: readonly Named[]): number {
  const roles = trick.map(modelRole)
  const first = (role: string) => roles.indexOf(role as never)
  if (first("skull-king") >= 0 && first("mermaid") >= 0) return first("mermaid")
  if (first("skull-king") >= 0) return first("skull-king")
  if (first("pirate") >= 0) return first("pirate")
  if (first("mermaid") >= 0) return first("mermaid")
  const highest = (suit: string) => {
    let best = -1
    trick.forEach((card, i) => {
      if (roles[i] === "suited" && suitOfName(card.key) === suit && (best < 0 || numberOfName(card.key) > numberOfName(trick[best]!.key))) best = i
    })
    return best
  }
  if (highest(TRUMP) >= 0) return highest(TRUMP)
  const lead = roles.findIndex((role) => role !== "escape")
  return lead < 0 ? 0 : highest(suitOfName(trick[lead]!.key))
}

/** The bonus a trick gives its taker, from the names (p. 13): the 14s, and the character captured by the card that won. */
export function modelBonus(trick: readonly Named[]): number {
  const winner = modelRole(trick[modelWinner(trick)]!)
  return trick.reduce((sum, card) => {
    const role = modelRole(card)
    if (role === "suited" && numberOfName(card.key) === 14) return sum + (suitOfName(card.key) === TRUMP ? 20 : 10)
    if (role === "mermaid" && winner === "pirate") return sum + 20
    if (role === "pirate" && winner === "skull-king") return sum + 30
    if (role === "skull-king" && winner === "mermaid") return sum + 40
    return sum
  }, 0)
}

/** The points of a round, from the bids and the tricks (p. 12) and the bonus (p. 13), written again. */
export function modelPoints(bid: number, tricks: number, cards: number, bonus: number): number {
  if (bid === 0) return tricks === 0 ? 10 * cards : -10 * cards
  return tricks === bid ? 20 * bid + bonus : -10 * Math.abs(tricks - bid)
}

/** The cards of a trick, by name. */
export const namedTrick = (state: State, plays: readonly Play[]): Named[] =>
  plays.map((play) => (play.as === undefined ? { key: keyOfId(state.ids, CATALOGUE, play.card) } : { key: keyOfId(state.ids, CATALOGUE, play.card), as: play.as }))

// --- The invariants of a state

/** What does not hold in `state`, one sentence each: `[]` for a sound state. */
export function problems(state: State): string[] {
  const s = state
  const found: string[] = []
  const n = s.seats.length
  const cards = cardsOf(s)
  const all = [...s.hands.flat(), ...s.ghost, ...s.deck, ...s.trick.map((play) => play.card), ...s.taken.flat().map((play) => play.card)]
  if (all.length !== CATALOGUE.length || new Set(all).size !== CATALOGUE.length) found.push(`the cards are not each in one place: ${all.length} cards, ${new Set(all).size} different`)
  if (new Set(s.ids).size !== CATALOGUE.length || !all.every((id) => s.ids.includes(id))) found.push("a card holds no id of the table, or two cards one id")
  const plays = [...s.taken.flat(), ...s.trick]
  s.hands.forEach((hand, seat) => {
    const played = plays.filter((play) => play.seat === seat).length
    if (hand.length + played !== cards) found.push(`seat ${seat} holds ${hand.length} cards and played ${played} of the ${cards} dealt`)
  })
  const ghostPlayed = plays.filter((play) => play.seat === null).length
  if (n === 2 ? s.ghost.length + ghostPlayed !== cards : s.ghost.length + ghostPlayed !== 0) found.push(`Graybeard's ghost holds ${s.ghost.length} cards and played ${ghostPlayed}`)
  if (s.deck.length !== CATALOGUE.length - handCount(s) * cards) found.push(`the deck holds ${s.deck.length} cards`)
  for (const play of plays) {
    const key = keyOfId(s.ids, CATALOGUE, play.card)
    if (key === "tigress" && play.as === undefined) found.push("the Tigress was played with no declaration")
    if (key !== "tigress" && play.as !== undefined) found.push(`${key} was played with a declaration`)
    if (key === "tigress" && play.seat === null && play.as !== "escape") found.push("Graybeard's ghost's Tigress was not an Escape")
  }
  if (s.trick.length >= handCount(s)) found.push("a complete trick was not taken")
  for (const trick of s.taken) if (trick.length !== handCount(s)) found.push(`a trick of ${trick.length} cards was taken`)
  if (s.sheet.length !== s.round && s.sheet.length !== s.round - 1) found.push(`the sheet has ${s.sheet.length} rows in round ${s.round}`)
  if (isScored(s) && (s.hands.some((hand) => hand.length > 0) || s.trick.length > 0 || s.taken.length !== cards)) found.push("a round was scored before its last trick")
  const stage = stageOf(s)
  for (const [id, bid] of Object.entries(s.bids)) {
    if (bid !== null && (!Number.isInteger(bid) || bid < 0 || bid > cards)) found.push(`${id} bid ${bid}`)
  }
  if ((stage === "play" || stage === "between") && Object.values(s.bids).some((bid) => bid === null)) found.push("the tricks are played before every bid is in")
  if (stage === "bid" && (s.trick.length > 0 || s.taken.length > 0)) found.push("a card was played before the bids were all in")
  if (s.dealer < 0 || s.dealer >= n) found.push(`the dealer is seat ${s.dealer}`)
  // The order of every trick: its leader is the winner of the trick before, or the seat on the dealer's left, and then the order of the table
  let leader: number | null = (s.dealer + 1) % n
  for (const trick of [...s.taken, ...(s.trick.length > 0 ? [s.trick] : [])]) {
    const order = orderOf(s, leader)
    if (trick.some((play, i) => play.seat !== order[i])) found.push(`a trick was played out of order: ${trick.map((play) => play.seat).join(", ")}`)
    if (trick.length === handCount(s)) leader = winnerOf(s, trick).seat
  }
  if (stage === "play" && leaderOf(s) !== (s.trick[0]?.seat ?? leader)) found.push("the leader is not the winner of the last trick")
  // Every card played followed suit when it had to: the hand of a seat at a trick is what it holds now and what it played from that trick on
  const tricks = [...s.taken, s.trick]
  tricks.forEach((trick, t) => {
    trick.forEach((play, i) => {
      if (play.seat === null) return
      const later = tricks.slice(t).flatMap((other, u) => other.filter((p, j) => p.seat === play.seat && (u > 0 || j >= i)).map((p) => p.card))
      const hand = [...s.hands[play.seat]!, ...later]
      const before = trick.slice(0, i)
      const probe: State = { ...s, trick: before, hands: s.hands.map((h, seat) => (seat === play.seat ? hand : h)) }
      if (!playableOf(probe, play.seat).includes(play.card)) found.push(`seat ${play.seat} played ${keyOfId(s.ids, CATALOGUE, play.card)} where it had to follow suit`)
    })
  })
  return found
}

// --- Playing at random

/** A legal action for a player the game waits for, chosen at random: a bid from 0 to the cards dealt, a card the player may play (an Escape a little more often, the Tigress either way), the deal. */
export function randomAction(state: State, rng: Rng): Action {
  const who = waiting(state)
  const playerId = who[Math.floor(rng() * who.length)]!
  const seat = seatIn(state, playerId)
  switch (stageOf(state)) {
    case "bid":
      return { type: "bid", playerId, amount: Math.floor(rng() * (cardsOf(state) + 1)) }
    case "play": {
      const options = playableOf(state, seat)
      // an Escape now and then more often than chance would play one, so that tricks of escapes only come up
      const escapes = options.filter((card) => keyOfId(state.ids, CATALOGUE, card) === "escape")
      const pool = escapes.length > 0 && rng() < 0.5 ? escapes : options
      const card = pool[Math.floor(rng() * pool.length)]!
      return keyOfId(state.ids, CATALOGUE, card) === "tigress" ? { type: "play", playerId, card, as: rng() < 0.5 ? "pirate" : "escape" } : { type: "play", playerId, card }
    }
    case "between":
      return { type: "deal", playerId }
    case "over":
      throw new Error("Nobody plays once the game is over")
  }
}

