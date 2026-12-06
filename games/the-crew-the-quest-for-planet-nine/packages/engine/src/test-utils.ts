import { type PlayerInfo, keyOfId, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { plainAction } from "./autoplay"
import { CATALOGUE, type CardKey, type TaskKey, type Token } from "./catalogue"
import { GAME } from "./game"
import { idOf, membersOf } from "./machine"
import { MISSION } from "./options"
import { setupGame } from "./setup"
import type { Action, CrewStep, Phase, State } from "./types"
import { playerView } from "./view"

/**
 * Helpers shared by the tests. They build states and actions; the rules are not written again here but for the small model of the verdict in `simulation.test.ts`. Cards are named by their face and found
 * by it in the state: a test never knows which id a card holds.
 */

/** The seed of the `i`th game of a test: the deal uses the LOW 32 bits of a seed and the ids of the cards the HIGH bits (`sideSeed`), so this one moves both halves. */
export function seedOf(i: number): number {
  return (i + 1) * 2 ** 32 + (Math.imul(i + 1, 0x9e3779b1) >>> 0)
}

export const PLAYER_IDS = ["ann", "bob", "cid", "dee", "eve"] as const

/** The first `n` players of the tests, in seat order. */
export function players(n: number): PlayerInfo[] {
  return PLAYER_IDS.slice(0, n).map((id) => ({ id, nickname: id.toUpperCase() }))
}

/** A real game of mission `mission`, set up and dealt. */
export function newState(n: number, seed: number = seedOf(0), mission = 1): State {
  return setupGame({ players: players(n), seed, options: { [MISSION]: mission } })
}

/** Plays an action and gives the new state. */
export const act = (state: State, action: Action): State => step(state, action).state

/** Plays an action and gives what it said: the new state and the entries of the log. */
export const said = (state: State, action: Action): CrewStep => step(state, action)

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

/** The player of a seat. */
export const idAt = (state: State, seat: number): string => state.seats[seat]!

/** The seat of a player. */
export function seatIn(state: State, playerId: string): number {
  const seat = seatOf(state.seats, playerId)
  if (seat < 0) throw new Error(`${playerId} is not at the table`)
  return seat
}

/** The faces of a list of ids, in the same order. */
export const names = (state: State, ids: readonly number[]): CardKey[] => ids.map((id) => keyOfId(state.ids, CATALOGUE, id))

/** The id of a card in this attempt. */
export const card = (state: State, key: CardKey): number => idOf(state, key)

/** The faces in a seat's hand. */
export const handOf = (state: State, seat: number): CardKey[] => names(state, state.hands[seat]!)

/** One move: the absent player's plain move for the first player the game waits for, or the clock's deal when it waits for nobody (the break of a lost attempt). */
export function playOne(state: State): State {
  const [who] = waiting(state)
  return who === undefined ? act(state, { type: "nextRound", playerId: "system", at: 0 }) : act(state, plainAction(state, who))
}

/** Plays one move after another (`playOne`) until `stop` says so or the game is over. Gives the state it stopped on. */
export function playUntil(state: State, stop: (state: State) => boolean, max = 5_000): State {
  let s = state
  for (let moves = 0; moves < max; moves++) {
    if (GAME.isOver(s) || stop(s)) return s
    s = playOne(s)
  }
  throw new Error("The game did not get there")
}

/** The plain move of the first player the game waits for. */
export function plainMove(state: State): Action {
  const [who] = waiting(state)
  if (who === undefined) throw new Error("The game waits for nobody")
  return plainAction(state, who)
}

/** A task as a test lays it: the card, its token, its owner. */
export type RigTask = { card: TaskKey; token?: Token | null; owner?: number | null }

/**
 * A state set by hand for a rule's test, from a real game of `n` players and mission `mission`: the hands (by seat) and JARVIS's rows are given by faces, and so are the tasks; the attempt is at the
 * tricks unless `phase` says otherwise, with nothing played. The commander is the holder of the rocket 4 unless given. The cards nobody is given are left out of the attempt: a test of a few tricks needs
 * no full hands.
 */
export function rigged(
  n: number,
  setup: {
    mission?: number
    hands: CardKey[][]
    jarvis?: { up: CardKey[]; down: CardKey[] }
    tasks?: RigTask[]
    commander?: number
    order?: number[]
    phase?: Phase
    named?: number[]
    seed?: number
  },
): State {
  const base = newState(n, setup.seed ?? seedOf(0), setup.mission ?? 1)
  const id = (key: CardKey) => idOf(base, key)
  const hands = setup.hands.map((hand) => hand.map(id))
  const holder = setup.hands.findIndex((hand) => hand.includes("rocket-4"))
  const state: State = {
    ...base,
    phase: setup.phase ?? "tricks",
    commander: setup.commander ?? (holder < 0 ? 0 : holder),
    hands,
    jarvis: setup.jarvis ? { up: setup.jarvis.up.map(id), down: setup.jarvis.down.map(id) } : n === 2 ? { up: [], down: [] } : null,
    tasks: (setup.tasks ?? []).map((task) => ({ card: task.card, token: task.token ?? null, owner: task.owner ?? null })),
    answers: [],
    named: setup.named ?? [],
    side: null,
    gifts: {},
    proposal: null,
    accepted: [],
    passed: [],
    radio: base.seats.map(() => null),
    trick: [],
    tricks: [],
  }
  state.order = setup.order ?? membersOf(state)
  state.answers = membersOf(state).map(() => null)
  return state
}

/** What the attempt waits for, as everybody sees it: `play`, `take`, `lost`… */
export const phaseOf = (state: State): string => viewOf(state, null).phase.kind

/** Plays the plain moves of what comes before the next card (the opening of a real game, what is said before a trick), until the attempt waits for a card, or ends. */
export const toPlay = (state: State): State => playUntil(state, (s) => ["play", "lost", "won"].includes(phaseOf(s)))

/** Plays the card of face `key`, by the player who acts for the member whose turn it is, once what comes before it is played. */
export function playCard(state: State, key: CardKey): State {
  const s = toPlay(state)
  const [who] = waiting(s)
  if (who === undefined) throw new Error(`Nobody plays ${key}`)
  return act(s, { type: "play", playerId: who, card: card(s, key) })
}

/** Plays the cards of a trick, given by faces, each by the player who acts for its member, in the order of the trick. */
export function playTrick(state: State, keys: CardKey[]): State {
  return keys.reduce(playCard, state)
}
