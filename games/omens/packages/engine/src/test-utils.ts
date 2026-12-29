import { type PlayerInfo, type Rng, issueIds, createRng } from "@pbgo/engine-kit"
import { CATALOGUE, type CardKey } from "./catalogue"
import { step } from "./flow"
import { choosable, idOf, keyOf, sortHand, targetsOf, waitingFor } from "./machine"
import { setupGame } from "./setup"
import type { Action, State } from "./types"

export const players = (n: number): PlayerInfo[] => ["ann", "bob", "cid", "dee", "eve", "fay"].slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))

/** The deal reads the low bits of a seed and the ids the high ones: this moves both. */
export const seedOf = (i: number): number => (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)

/** A table whose hands are given by name, `starter` first to play. Every other card is set aside. Teams are ann and cid against bob and dee at four. */
export function layout(hands: CardKey[][], extra: Partial<State> = {}): State {
  const s = setupGame({ players: players(hands.length), seed: seedOf(3) })
  const ids = issueIds(CATALOGUE.length, createRng(5))
  const id = (key: CardKey) => ids[CATALOGUE.indexOf(key)]!
  const held = hands.flat()
  const state: State = { ...s, ids, cards: CATALOGUE.map((_, i) => i), teams: hands.map((_, seat) => seat % 2), starter: 0, stage: { kind: "play", seat: 0, front: 0 }, table: [], hands: [], rest: CATALOGUE.filter((key) => !held.includes(key)).map(id), ...extra }
  state.hands = hands.map((hand) => sortHand(state, hand.map(id)))
  return state
}

export const idIn = (s: State, key: CardKey): number => s.ids[CATALOGUE.indexOf(key)]!
export const handOf = (s: State, seat: number): CardKey[] => s.hands[seat]!.map((card) => keyOf(s, card))
export const inFront = (s: State): Record<string, CardKey> => Object.fromEntries(s.table.map(({ seat, card }) => [idOf(s, seat), keyOf(s, card)]))
export const discarded = (s: State): CardKey[] => s.discard.map((card) => keyOf(s, card)).sort()

export const act = (s: State, action: Action): State => step(s, action).state
export const play = (s: State, playerId: string, key: CardKey, front?: string): State => act(s, { type: "play", playerId, card: idIn(s, key), ...(front ? { front } : {}) })
export const choose = (s: State, playerId: string, key: CardKey): State => act(s, { type: "choose", playerId, card: idIn(s, key) })
export const take = (s: State, playerId: string, target: string): State => act(s, { type: "take", playerId, target })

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

/** A legal move drawn at random for one of the players waited for. */
export function randomAction(s: State, rng: Rng): Action {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!
  const playerId = pick(waitingFor(s))
  const seat = s.seats.indexOf(playerId)
  const targets = targetsOf(s, seat).map((other) => idOf(s, other))
  switch (s.stage.kind) {
    case "play": {
      const card = pick(choosable(s, seat))
      return keyOf(s, card) === "dream" && targets.length > 0 && rng() < 0.7 ? { type: "play", playerId, card, front: pick(targets) } : { type: "play", playerId, card }
    }
    case "law":
      return { type: "law", playerId, side: pick(["lower", "higher"] as const) }
    case "jealousy":
    case "wrath":
    case "betrayal":
      return { type: "take", playerId, target: pick(targets) }
    case "secret":
      return { type: "secret", playerId, target: pick(targets), way: pick(["show", "ask"] as const) }
    case "absolute":
      return { type: "absolute", playerId, target: pick(targets) }
    case "scored":
      return { type: "deal", playerId }
    default:
      return { type: "choose", playerId, card: pick(choosable(s, seat)) }
  }
}

/** What is wrong with a state, in words. */
export function problems(s: State): string[] {
  const out: string[] = []
  const places = [...s.hands.flat(), ...s.table.map((play) => play.card), ...s.discard, ...s.rest]
  if (new Set(places).size !== places.length) out.push("a card is in two places")
  if (places.length !== s.cards.length) out.push(`${places.length} cards for ${s.cards.length}`)
  if (new Set(s.table.map((play) => play.seat)).size !== s.table.length) out.push("two cards in front of a player")
  if (s.law && !s.table.some((play) => keyOf(s, play.card) === "law")) out.push("a Law with no Law in play")
  if (s.stage.kind === "play" && choosable(s, s.stage.seat).length === 0) out.push("a player with nothing to play")
  return out
}
