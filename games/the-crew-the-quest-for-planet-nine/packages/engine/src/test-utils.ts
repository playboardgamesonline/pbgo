import { type PlayerInfo, type Rng, keyOfId, seatOf } from "@pbgo/engine-kit"
import { step } from "./actions"
import { OPENING, applies } from "./attempt"
import { plainAction } from "./autoplay"
import { CATALOGUE, type CardKey, TASK_KEYS, type TaskKey, type Token, isRocket } from "./catalogue"
import { askerOf, pickableOf } from "./commander"
import { GAME } from "./game"
import { verdictOf } from "./judge"
import { hasJarvis, heldBy, idOf, keyOf, membersOf, missionOfState, nextToPlayOf, playableOf, tricksPerAttempt } from "./machine"
import { MISSION } from "./options"
import { communicableOf, windowOpen } from "./radio"
import { setupGame } from "./setup"
import { isLost } from "./turns"
import { type Action, type Choice, type CrewStep, JARVIS_SEATS, type Phase, SIDES, type State } from "./types"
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

// --- What must hold in every state, whatever the move that made it

/** The play that wins a trick, from the faces alone (pp. 3–4): the highest rocket, else the highest card of the suit led. Written again here, apart from the engine's `winnerOf`. */
export function bookletWinner<P extends { face: CardKey }>(plays: readonly P[]): P {
  const suit = (face: CardKey) => face.slice(0, face.indexOf("-"))
  const value = (face: CardKey) => Number(face.slice(face.indexOf("-") + 1))
  const rockets = plays.filter((play) => suit(play.face) === "rocket")
  const contenders = rockets.length > 0 ? rockets : plays.filter((play) => suit(play.face) === suit(plays[0]!.face))
  return contenders.reduce((best, play) => (value(play.face) > value(best.face) ? play : best))
}

/** The member who wins a trick of the state, from its faces. */
export const trickWonBy = (s: State, plays: readonly { member: number; card: number }[]): number =>
  bookletWinner(plays.map((play) => ({ member: play.member, face: keyOf(s, play.card) }))).member

/** The cards each member holds once dealt, by table size (pp. 8, 19–20): JARVIS's fourteen at two players; one member drawn at random gets the 40th card at three. */
const DEALT: Record<number, string> = { 2: "13,13,14", 3: "13,13,14", 4: "10,10,10,10", 5: "8,8,8,8,8" }

/**
 * What does not hold in `s`, one sentence each, `[]` for a sound state: every card in one place, the cards each member was dealt, the crew's order, JARVIS's rows, the task cards and their tokens, who
 * holds them by the step of the opening, the members named, the side and the pass, the proposals, the radio, the tricks played in the crew's order from their leader, the break. The rules of a move are
 * checked by `simulation.test.ts`, against the booklet written again.
 */
export function problems(s: State): string[] {
  const found: string[] = []
  const n = s.seats.length
  const m = missionOfState(s)
  const members = membersOf(s)
  const after = (phase: Phase) => OPENING.indexOf(s.phase) > OPENING.indexOf(phase)
  const sorted = (ids: readonly number[]) => [...ids].sort((a, b) => a - b).join()

  // the box: forty different ids, each card in one place
  if (s.ids.length !== CATALOGUE.length || new Set(s.ids).size !== s.ids.length) found.push(`the ids are not ${CATALOGUE.length} different numbers`)
  const rows = s.jarvis ? [...s.jarvis.up, ...s.jarvis.down].filter((card): card is number => card !== null) : []
  const placed = [...s.hands.flat(), ...rows, ...s.trick.map((play) => play.card), ...s.tricks.flat().map((play) => play.card)]
  if (sorted(placed) !== sorted(s.ids)) found.push(`the cards are not each in one place (${placed.length} placed)`)

  // one entry per seat or member, the crew's order, the commander
  if (s.hands.length !== n || s.radio.length !== n) found.push("the hands or the radios are not one per seat")
  if (s.answers.length !== members.length) found.push("the answers are not one per member")
  if ([...s.order].sort((a, b) => a - b).join() !== members.join()) found.push(`the crew's order is not its members (${s.order.join()})`)
  if (!Number.isInteger(s.commander) || s.commander < 0 || s.commander >= n) found.push("the commander is not a player")
  if (!Number.isInteger(s.attempt) || s.attempt < 1) found.push("the attempt is not a number from 1")

  // JARVIS's rows: seven columns, a face-down card never left uncovered between two tricks
  if (hasJarvis(s) !== (s.jarvis !== null)) found.push("JARVIS's rows are missing at two players, or there at a larger table")
  if (s.jarvis) {
    if (s.jarvis.up.length !== 7 || s.jarvis.down.length !== 7) found.push("JARVIS has not seven columns")
    if (s.trick.length === 0 && s.jarvis.up.some((card, column) => card === null && s.jarvis!.down[column] !== null)) found.push("a face-down card of JARVIS lies uncovered between two tricks")
  }

  // the cards each member was dealt: what they hold and what they played, whatever was passed or drawn
  const played = members.map(() => 0)
  for (const play of [...s.tricks.flat(), ...s.trick]) played[play.member] = played[play.member]! + 1
  const dealt = members.map((member) => heldBy(s, member).length + played[member]!)
  const shape = n === 3 ? [...dealt].sort((a, b) => a - b).join() : dealt.join()
  if (shape !== DEALT[n]) found.push(`the members were not dealt the cards of the rules (${dealt.join()})`)

  // the task cards: the mission's number, different, its tokens; nobody holds one before the tasks are given out, everybody's are given after
  if (s.tasks.length !== m.tasks) found.push(`${s.tasks.length} task cards for ${m.tasks}`)
  if (new Set(s.tasks.map((task) => task.card)).size !== s.tasks.length || s.tasks.some((task) => !TASK_KEYS.includes(task.card))) found.push("the task cards are not different cards of the box")
  const tokens = s.tasks.map((task) => task.token ?? "-").sort().join()
  if (tokens !== [...m.tokens, ...Array<string>(Math.max(0, m.tasks - m.tokens.length)).fill("-")].sort().join()) found.push(`the tokens are not the mission's (${tokens})`)
  if (s.tasks.some((task) => task.owner !== null && !members.includes(task.owner))) found.push("a task is held by somebody who is not a member")
  if ((s.phase === "seat" || s.phase === "tokens") && s.tasks.some((task) => task.owner !== null)) found.push("a task is held before the tasks are given out")
  if (after("distribution") && s.tasks.some((task) => task.owner === null)) found.push("a task is held by nobody after the tasks were given out")
  if (s.answers[s.commander] !== null) found.push("the commander answered their own question")

  // the members the special rules name, once named
  const named = m.named ? (after("question") ? 1 : 0) : m.silence ? (after("silence") ? 1 : 0) : m.pinkNine ? (s.phase === "tricks" ? 1 : 0) : m.roles ? (s.phase === "tricks" ? 2 : 0) : 0
  if (s.named.length !== named || s.named.some((member) => !members.includes(member)) || new Set(s.named).size !== s.named.length) found.push(`the members named are not the mission's (${s.named.join()})`)
  if (m.named && s.named[0] === s.commander) found.push("the commander named themselves for missions 5, 33 and 41")

  // the side and the pass, the proposals
  if (s.phase === "give" && s.side === null) found.push("the pass has no side")
  if (s.side !== null && s.phase !== "give" && s.phase !== "roles" && s.phase !== "tricks") found.push("a side is agreed before the distress signal")
  const gifts = Object.keys(s.gifts)
  if (s.phase === "give") {
    if (gifts.sort().join() !== [...s.seats].sort().join()) found.push("the pass does not wait for a card of each player")
    s.seats.forEach((playerId, seat) => {
      const card = s.gifts[playerId]
      if (card !== null && card !== undefined && (!s.hands[seat]!.includes(card) || isRocket(keyOf(s, card)))) found.push(`${playerId} gave a card that is not theirs to give`)
    })
  } else if (gifts.length > 0) found.push("cards are given outside the pass")
  const deciding = s.phase === "handover" || s.phase === "distress" || s.phase === "roles"
  if (s.proposal && (!deciding || !s.seats[s.proposal.by])) found.push("a proposal outside a decision of the crew")
  if (!s.proposal && s.accepted.length > 0) found.push("a proposal accepted that is not on the table")
  if (s.proposal && (s.accepted.includes(s.proposal.by) || new Set(s.accepted).size !== s.accepted.length)) found.push("a proposal accepted by its author, or twice by a player")
  if (!deciding && s.phase !== "tricks" && s.passed.length > 0) found.push("a player passed outside a decision and the window")
  if (new Set(s.passed).size !== s.passed.length || s.passed.some((seat) => !s.seats[seat])) found.push("a player passed twice, or a stranger passed")

  // the radio: the card communicated is held or was played by its player; the token has a place but in a dead zone
  s.radio.forEach((radio, seat) => {
    if (radio === null) return
    const playedBy = [...s.tricks.flat(), ...s.trick].some((play) => play.member === seat && play.card === radio.card)
    if (!s.hands[seat]!.includes(radio.card) && !playedBy) found.push(`the card ${s.seats[seat]} communicated is neither in their hand nor played by them`)
    if ((radio.place === null) !== m.deadZone) found.push("a radio token with a place in a dead zone, or with none outside it")
  })

  // the tricks: as many cards as members, played in the crew's order from the leader, the commander leading the first and the winner of each the next
  if (s.phase !== "tricks" && (s.trick.length > 0 || s.tricks.length > 0)) found.push("cards were played before the tricks")
  if (s.tricks.length > tricksPerAttempt(s)) found.push("more tricks than an attempt has")
  let leader = s.commander
  for (const plays of [...s.tricks, s.trick]) {
    const at = s.order.indexOf(leader)
    if (plays.some((play, i) => play.member !== s.order[(at + i) % s.order.length])) found.push("a trick was not played in the crew's order from its leader")
    if (plays.length === s.order.length) leader = trickWonBy(s, plays)
  }
  if (s.tricks.some((plays) => plays.length !== s.order.length) || s.trick.length >= s.order.length) found.push("a trick does not hold one card of each member")
  const verdict = verdictOf(s)
  if (verdict !== null && s.trick.length > 0) found.push("a card was played after the attempt ended")
  if (s.break && verdict?.kind !== "lost") found.push("the clock of a break runs while no attempt is lost")
  if (!applies(s, s.phase)) found.push(`the attempt is at a step its mission does not have (${s.phase})`)
  return found
}

// --- A legal move at random

/** The moves of the tokens the commander may make in missions 23 and 40: a swap of two tokens, or a token shifted onto a task card with none. */
function tokenMoves(s: State): { from: number; to: number }[] {
  const move = missionOfState(s).tokenMove
  return s.tasks.flatMap((source, from) =>
    s.tasks.flatMap((target, to) => (from !== to && source.token !== null && (move === "swap" ? target.token !== null : target.token === null) ? [{ from, to }] : [])),
  )
}

/** A choice to propose to the crew, at random: a side for the pass, a task handed over to another member, the two roles of mission 50. */
function choiceAt(s: State, rng: Rng): Choice {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rng() * items.length)]!
  const members = membersOf(s)
  if (s.phase === "distress") return { side: pick(SIDES) }
  if (s.phase === "handover") {
    const task = pick(s.tasks.map((_, at) => at))
    return { task, to: pick(members.filter((member) => member !== s.tasks[task]!.owner)) }
  }
  const first = pick(members)
  return { first, last: pick(members.filter((member) => member !== first)) }
}

/**
 * A legal move of `playerId`, one of the players the game waits for, at random: what a table does, from the choices the rules leave. Proposals are refused now and then, the radio is used a quarter of the
 * times it may be, the tokens are moved more often than not.
 */
export function randomAction(s: State, rng: Rng, playerId: string): Action {
  const seat = seatIn(s, playerId)
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rng() * items.length)]!
  const chance = (p: number) => rng() < p
  if (isLost(s)) return { type: "deal", playerId }
  switch (s.phase) {
    case "seat":
      return { type: "seatJarvis", playerId, after: pick(JARVIS_SEATS) }
    case "tokens": {
      const moves = tokenMoves(s)
      return moves.length > 0 && chance(0.6) ? { type: "moveToken", playerId, ...pick(moves) } : { type: "skip", playerId }
    }
    case "take":
      return { type: "take", playerId, task: pick(s.tasks.flatMap((task, at) => (task.owner === null ? [at] : []))) }
    case "decision":
    case "distribution":
    case "question":
      if (askerOf(s) !== undefined) return { type: "answer", playerId, yes: chance(0.5) }
      return { type: "pick", playerId, member: pick(pickableOf(s)) }
    case "silence":
      return { type: "pick", playerId, member: pick(pickableOf(s)) }
    case "handover":
    case "distress":
    case "roles":
      if (s.proposal) return chance(0.8) ? { type: "accept", playerId } : { type: "refuse", playerId }
      return s.phase === "roles" || chance(0.3) ? { type: "propose", playerId, ...choiceAt(s, rng) } : { type: "skip", playerId }
    case "give":
      return { type: "give", playerId, card: pick(s.hands[seat]!.filter((card) => !isRocket(keyOf(s, card)))) }
    case "tricks": {
      const radio = communicableOf(s, seat)
      if (radio.length > 0 && chance(0.25)) return { type: "communicate", playerId, card: pick(radio).card }
      if (windowOpen(s)) return { type: "skip", playerId }
      return { type: "play", playerId, card: pick(playableOf(s, nextToPlayOf(s)!)) }
    }
  }
}
