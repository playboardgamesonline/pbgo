import { deepEqual, deepFreeze, reorderKeys } from "./conformance"
import type { GameDefinition, PlayerAction } from "./contract"
import { deadlineOf } from "./deadline"
import { isEngineError } from "./errors"
import { type LogEntry, playStepFor, stepOf } from "./log"
import { createRng, type Rng } from "./rng"
import { playFor, waitingPlayers } from "./turns"

// For the tests of a game, never for its engine (`@pbgo/engine-kit/testing`).

/** One move of a simulated game: what the game was, what was played and by whom, what it became and what the move said happened */
export type SimulatedMove<State, Action, E> = {
  /** The number of the move, from 0 */
  index: number
  /** Where in the run this move is, for a message: `4 players, seed 7, move 132` */
  at: string
  /** The state before the move, frozen: a move that writes into it throws */
  before: State
  /** The action a player sent, or the clock's; null when the move was played for an absent player */
  action: Action | null
  /** Who moved: a player's id, or `"system"` for a deadline the clock played */
  by: string
  /** How the move came: a player's action, a play for an absent player, or a deadline of the clock */
  how: "action" | "playedFor" | "deadline"
  after: State
  /** What the move said happened, in full (the events as their own players read them) */
  events: E[]
  /** The entries the move adds to the log, with who reads each in full and what the others read instead */
  entries: readonly LogEntry<E>[]
}

export type SimulateOptions<State, Action extends PlayerAction, E> = {
  /** The state the game starts from: `newState(n, seed)` of the game's test utilities, or a rigged one */
  state: State
  /** The seed of the choices of this run (not the game's own seed, which is in the state) */
  seed: number
  /** A legal action for `playerId`, one of the players the game waits for, chosen with `rng`: the choices a table makes, at random */
  randomAction: (state: State, rng: Rng, playerId: string) => Action
  /** The share of the moves that are played for the mover, as for a player who is away (0 by default; a third is what the games' tests use) */
  away?: number
  /**
   * The time the game is played at: the first move's, in milliseconds, and how long each move takes. With it every action carries its time (`at`), so the clocks of the game start, and a deadline that is due is played by the clock. Without it no
   * action carries a time and no deadline is played, as in a test that gives none.
   */
  clock?: { start: number; perMove: number }
  /** The most moves a run plays before it gives up (20 000 by default): a game that has not ended by then is a problem */
  maxMoves?: number
  /** Called after every move, with what happened: the game's own checks, against its rules written again */
  onMove?: (move: SimulatedMove<State, Action, E>) => void
  /** The words that say which run this is, at the head of `at`: `4 players, seed 7` */
  label?: string
}

export type Simulated<State> = {
  /** The state the run ended on */
  state: State
  /** How many moves were played, and how many of them for an absent player and by the clock */
  moves: number
  playedFor: number
  deadlines: number
  /** The game is over */
  over: boolean
  /** What is wrong, whatever the game, in sentences; an empty list when nothing is */
  problems: string[]
}

type Simulable<State, Action extends PlayerAction, E> = Pick<
  GameDefinition<State, Action, unknown, unknown, E>,
  "apply" | "step" | "isOver" | "waitingFor" | "activePlayer" | "autoPlayFor" | "autoPlayStep" | "autoPlay" | "debug" | "nextDeadline"
>

/**
 * A whole game played at random, the way every game's simulation test plays one: the players the game waits for move in turn with `randomAction`, a share of the moves is played for a player who is away, the clock plays its deadlines when the run
 * has one, and `onMove` is told each move so that the game checks it against its rules. What must hold whatever the game is checked here, once for all of them:
 *
 * - a move never writes into the state it is given (the state is frozen before each move);
 * - a stored copy of the state plays the same move: no order is taken from the keys of an object (`reorderKeys`);
 * - `autoPlayStep` and `playFor` agree on the play for an absent player;
 * - no move the run plays is refused: an action of `randomAction`, a play for an absent player, a deadline of the clock;
 * - the game always waits for somebody or for the clock until it is over, and it ends.
 *
 * ```ts
 * const run = simulate(GAME, { state: newState(4, seedOf(7)), seed: 7, randomAction, away: 1 / 3, label: "4 players, seed 7", onMove: checkMove })
 * expect(run.problems).toEqual([])
 * ```
 */
export function simulate<State, Action extends PlayerAction, E = unknown>(game: Simulable<State, Action, E>, options: SimulateOptions<State, Action, E>): Simulated<State> {
  const { seed, randomAction, away = 0, clock, maxMoves = 20_000, onMove, label = `seed ${seed}` } = options
  const rng = createRng(seed)
  const problems: string[] = []
  let state = options.state
  let now = clock?.start
  let moves = 0
  let playedFor = 0
  let deadlines = 0

  for (; moves < maxMoves && !game.isOver(state); moves++) {
    const at = `${label}, move ${moves}`
    const before = deepFreeze(state)
    const waiting = waitingPlayers(game, before)
    let move: SimulatedMove<State, Action, E>

    try {
      if (waiting.length === 0) {
        // nobody is waited for: the game waits for the clock, which plays the deadline at the time it is due
        const due = now === undefined ? null : deadlineOf(game, before)
        if (!due) {
          problems.push(`${at}: the game is not over, waits for nobody and has no deadline${now === undefined ? " (the run has no clock)" : ""}`)
          break
        }
        now = Math.max(now!, due.at)
        const action = { ...due.action, at: due.at }
        const stepped = stepOf(game, before, action)
        deadlines++
        move = { index: moves, at, before, action, by: action.playerId, how: "deadline", after: stepped.state, events: stepped.events.map((entry) => entry.event), entries: stepped.events }
      } else {
        // on a simultaneous step any of the waiting players may move first
        const mover = waiting[waiting.length === 1 ? 0 : Math.floor(rng() * waiting.length)]!
        if (away > 0 && rng() < away) {
          const played = playStepFor(game, before, mover, now)
          if (!deepEqual(playFor(game, before, mover, now), played.state)) problems.push(`${at}: autoPlayStep and playFor disagree`)
          playedFor++
          move = { index: moves, at, before, action: null, by: mover, how: "playedFor", after: played.state, events: played.events.map((entry) => entry.event), entries: played.events }
        } else {
          const chosen = randomAction(before, rng, mover)
          const action = now === undefined ? chosen : { ...chosen, at: now }
          const stepped = stepOf(game, before, action)
          if (!deepEqual(stepOf(game, reorderKeys(before), action).state, stepped.state)) problems.push(`${at}: a stored copy of the state plays another move (${JSON.stringify(action)})`)
          move = { index: moves, at, before, action, by: mover, how: "action", after: stepped.state, events: stepped.events.map((entry) => entry.event), entries: stepped.events }
        }
        if (now !== undefined) now += clock!.perMove
      }
    } catch (error) {
      // a move the game itself offered was refused: the run stops there. Anything else (a write into the frozen state, a bug) is thrown on
      if (!isEngineError(error)) throw error
      problems.push(`${at}: a legal move was refused with ${error.code}`)
      break
    }

    onMove?.(move)
    state = move.after
  }

  const over = game.isOver(state)
  if (!over && problems.length === 0) problems.push(`${label}: the game did not end in ${maxMoves} moves`)
  return { state, moves, playedFor, deadlines, over, problems }
}
